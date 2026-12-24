/* ====================== МИР ======================
   Карты rv=4: деревня может стоять где угодно и на любой земле, а земель в мире от двух до шести, не все сразу.
   Номера земель: 0 луг, 1 пустыня, 2 болото, 3 тайга (лежит в taiga, а не в biome), 4 пепельные земли, 5 грибной лес, 6 хрустальная долина.
   worldPlan ничего не меняет в игре: по нему же экран «Игра за тьму» узнаёт, где стоит чужая деревня. */
const BIOMES={
  0:{name:'Луг',on:'на лугу',from:'с лугов',mul:{farm:1.15}},
  1:{name:'Пустыня',on:'в пустыне',from:'из пустыни',mul:{stone:1.3}},
  2:{name:'Болото',on:'на болоте',from:'из болот',mul:{wood:1.25,fisher:1.25,stone:.7}},
  3:{name:'Тайга',on:'в тайге',from:'из тайги',mul:{wood:1.2,farm:.85},rare:'amber'},
  4:{name:'Пепельные земли',on:'в пепельных землях',from:'из пепельных земель',mul:{stone:1.25,wood:.75},rare:'obsid'},
  5:{name:'Грибной лес',on:'в грибном лесу',from:'из грибного леса',mul:{farm:1.2,wood:.85},rare:'glow'},
  6:{name:'Хрустальная долина',on:'в хрустальной долине',from:'из хрустальной долины',mul:{market:1.35,stone:1.1,farm:.7},rare:'cryst'}
};
/* особые ресурсы: добывает промысел, стоящий на своей земле */
const RARES=['amber','obsid','glow','cryst'],RARE_BIO={amber:3,obsid:4,glow:5,cryst:6},RARE_COL={amber:'#ffb23e',obsid:'#8a6cff',glow:'#58e6c8',cryst:'#c9b4ff'};
const RARE_B={amber:'Янтарный прииск',obsid:'Обсидиановая шахта',glow:'Светогрибная теплица',cryst:'Хрустальная копь'};
const HOME_GIFT={1:{food:25},3:{food:10},4:{food:25,wood:15},6:{food:25}};   /* запас тем, кому досталась скудная земля */
const ASH_FARM=.7,SHROOM_WINTER=.5;
const WORLD={home:0,list:[0],near:{0:1}};
let worldForce=null;   /* для проверок: {home,c,r} */
function bioAt(c,r){return c>=0&&c<COLS&&r>=0&&r<ROWS?(taiga[r][c]?3:biome[r][c]):0;}
function rareAt(c,r){return BIOMES[bioAt(c,r)].rare||'';}
function worldPlan(seed,rv){
  const dm=rv?mapDim(rv):[COLS,ROWS],COLS_=dm[0],ROWS_=dm[1],large=COLS_>40;
  const q=mulberry((seed^0x57a1c3)>>>0),F=worldForce||{},pick=l=>l.splice(Math.floor(q()*l.length),1)[0];
  let c=10+Math.floor(q()*(COLS_-20)),r=11+Math.floor(q()*(ROWS_-22));const h=q(),left=[0,1,2,3,4,5,6];let home=h<.22?0:1+Math.floor((h-.22)/.78*6);
  if(F.c!==undefined){c=F.c;r=F.r;}if(F.home!==undefined)home=F.home;
  left.splice(left.indexOf(home),1);const n=(large?3:2)+Math.floor(q()*4),kinds=[home];while(kinds.length<n)kinds.push(pick(left));
  const sites=[{c:c+(q()-.5)*3,r:r+(q()-.5)*3,k:home,w:.80}],m=n+(large?1:0)+Math.floor(q()*2.6);
  for(let i=1;i<m;i++){   /* следующая земля ложится туда, где до прежних дальше всего */
    let best=null,bd=-1;for(let t=0;t<14;t++){const x=q()*COLS_,y=q()*ROWS_;let d=1e9;sites.forEach(s=>{d=Math.min(d,hyp(s.c-x,s.r-y)*(s===sites[0]?.8:1));});if(d>bd){bd=d;best=[x,y];}}
    sites.push({c:best[0],r:best[1],k:i<n?kinds[i]:kinds[Math.floor(q()*n)],w:.88+q()*.26});
  }
  const p=[q()*6.28,q()*6.28,q()*6.28,q()*6.28],map=new Uint8Array(COLS_*ROWS_);
  for(let y=0;y<ROWS_;y++)for(let x=0;x<COLS_;x++){
    const X=x+2.3*Math.sin(y*.36+p[0])+1.1*Math.sin(y*.95+x*.3+p[1]),Y=y+2.3*Math.sin(x*.39+p[2])+1.1*Math.sin(x*.9-y*.25+p[3]);let k=0,b=1e9;
    sites.forEach(s=>{const d=hyp(X-s.c,Y-s.r)*s.w;if(d<b){b=d;k=s.k;}});map[y*COLS_+x]=k;}
  return {c:c,r:r,home:home,map:map};
}
/* до рельефа: место колокола и земли */
function worldPlace(seed,rv){
  const w=worldPlan(seed,rv);BELL.c=w.c;BELL.r=w.r;hasTaiga=hasDesert=false;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=w.map[r*COLS+c];taiga[r][c]=k===3;biome[r][c]=k===3?0:k;if(k===3)hasTaiga=true;if(k===1)hasDesert=true;}
}
/* после рельефа: какие земли есть в мире и чего больше вокруг деревни */
function worldScan(){
  const all={},near={};let n=0;for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const k=bioAt(c,r),d=hyp(c-BELL.c,r-BELL.r);all[k]=(all[k]||0)+1;if(d<17){near[k]=(near[k]||0)+1;n++;}}
  for(const k in near)near[k]/=n;WORLD.home=bioAt(BELL.c,BELL.r);WORLD.list=Object.keys(all).map(Number).filter(k=>all[k]>COLS*ROWS*.02);WORLD.near=near;
}
function worldText(){return 'Деревня стоит '+BIOMES[WORLD.home].on+'. '+(WORLD.list.length>1?'В этом мире: '+WORLD.list.map(k=>BIOMES[k].name.toLowerCase()).join(', ')+'.':'');}
/* подсказка при стройке: где эта постройка выгоднее; называем только земли этого мира */
function bioTip(t){
  if(t==='rare'){const l=WORLD.list.filter(k=>BIOMES[k].rare);return l.length?'Здесь: '+l.map(k=>BIOMES[k].name.toLowerCase()+' ('+RES_NOM[BIOMES[k].rare]+')').join(', ')+'.':'В этом мире таких земель нет: особые ресурсы привезёт воздушный караван.';}
  const l=[];WORLD.list.forEach(k=>{let m=BIOMES[k].mul[t]||1;if((k===0||k===3)&&G.rv<4)m=1;if(t==='farm'&&k===1)m=DES_FARM;if(t==='farm'&&k===4)m=ASH_FARM;if(m!==1)l.push(BIOMES[k].name.toLowerCase()+' '+(m>1?'+':'−')+Math.round(Math.abs(m-1)*100)+'%');});
  return l.length?'Добыча: '+l.join(', ')+'.':'';
}
/* ---------- кристаллы-исполины ----------
   В хрустальной долине стоят глыбы выше башен. В каждой застыл кто-то из прежних хозяев этих мест. Касание расскажет о нём,
   а «Топор и кирка» позволят расколоть глыбу: хрусталь, камень, и порой древний просыпается и по ночам встаёт на защиту деревни (G.anc, до трёх). */
const ANCIENT=[
  {m:'paladin',s:.62,a:'hum.idle',k:.3,r:.15,n:'Рыцарь без герба',t:'Рыцарь держит щит так, будто удар всё ещё летит. Таких доспехов не куют уже тысячу лет.'},
  {m:'healer',s:.60,a:'hum.cast',k:.55,r:-.2,n:'Жрица',t:'Она подняла руки к небу. На ладонях знаки, которых нет ни в одной книге.'},
  {m:'skel',s:.66,a:'hum.pose',k:.1,r:.1,n:'Последний король',t:'От короля остались одни кости, но он стоит. Рядом с ним в хрустале застыли пузырьки его последнего вздоха.'},
  {m:'mage',s:.60,a:'hum.cast',k:.8,r:.3,n:'Звездочёт',t:'Старик смотрит вверх. Похоже, он единственный знал, что будет дальше.'},
  {m:'ogre',s:.60,a:'hum.idle',k:.6,r:-.1,n:'Великан',t:'Великан закрыл лицо рукой. Даже он не успел убежать.'},
  {m:'soldier',s:.62,a:'hum.chop',k:.45,r:.2,n:'Страж ворот',t:'Страж так и не опустил оружие. Ворот за его спиной давно нет.'}
];
function genGiants(seed){
  const q=mulberry((seed^0x6e4d21)>>>0),cells=[];for(let r=2;r<ROWS-5;r++)for(let c=2;c<COLS-5;c++)if(biome[r+1][c+1]===6)cells.push([c,r]);if(cells.length<30)return;
  const want=Math.max(1,Math.min(COLS>40?6:5,Math.round(cells.length/170))),done=[],bag=[0,1,2,3,4,5];
  for(let t=0;t<500&&done.length<want;t++){
    const p=cells[Math.floor(q()*cells.length)],c=p[0],r=p[1],d=hyp(c+1-BELL.c,r+1-BELL.r);if(d<6.5||(done.length===0&&t<160&&d>10.5)||done.some(o=>hyp(o[0]-c,o[1]-r)<8))continue;
    let ok=true;for(let y=r-1;y<r+4&&ok;y++)for(let x=c-1;x<c+4;x++){const inn=x>=c&&x<c+3&&y>=r&&y<r+3;if(ramp[y][x]||rclear[y][x]||(inn&&(waterT[y][x]||rockAt[y][x]||hill[y][x]!==hill[r][c])))ok=false;}if(!ok)continue;
    const rk={c:c,r:r,w:3,h:3,vi:0,hits:28,get:45,gem:1,fig:bag.splice(Math.floor(q()*bag.length),1)[0],s:1.42+q()*.42,ry:(q()-.5)*1.1,tn:Math.floor(q()*3)};
    for(let y=r;y<r+3;y++)for(let x=c;x<c+3;x++){decor[y][x]=2;rockAt[y][x]=rk;}ROCKS.push(rk);done.push([c,r]);
  }
}
function gemTell(rk){const a=ANCIENT[rk.fig];rk.told=1;AUD.play('bless',{v:.35});toast(a.n+'. '+a.t+(upLv('tools')<1?' Расколоть кристалл можно с «Топором и киркой» из академии.':' Продолжайте касаться, чтобы расколоть кристалл.'),'',7000);}
function gemBreak(rk,x,y){
  const a=ANCIENT[rk.fig],n=20;G.res.cryst+=n;popText(x,y-44,'+'+n+' хрусталя','#d9c9ff');AUD.play('collapse');fxPulse(x,y,120,'#d9c9ff');for(let i=0;i<4;i++)dust(x+rnd(-30,30),y+rnd(-24,24),'#d9c9ff',12,i*.5);if(onView(x*U,y*U,1))CV.shake=Math.max(CV.shake,.5);
  G.anc=G.anc||[];
  if(G.anc.length<3&&Math.random()<.6){G.anc.push({c:rk.c,r:rk.r,x:x,y:y,flag:FIRST.flag,n:a.n});toast(a.n+' открывает глаза. Теперь каждую ночь древний будет выходить на защиту деревни.','good',6500);AUD.play('morph',{v:.6});}
  else toast(a.n+' рассыпается светлой пылью. Он ждал, чтобы его отпустили.','good',5200);
}
