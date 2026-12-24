/* ====================== МИР ======================
   Карты rv=4: деревня может стоять где угодно и на любой земле, а земель в мире от двух до пяти, не все сразу.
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
function worldPlan(seed){
  const q=mulberry((seed^0x57a1c3)>>>0),F=worldForce||{},pick=l=>l.splice(Math.floor(q()*l.length),1)[0];
  let c=10+Math.floor(q()*20),r=11+Math.floor(q()*30);const h=q(),left=[0,1,2,3,4,5,6];let home=h<.22?0:1+Math.floor((h-.22)/.78*6);
  if(F.c!==undefined){c=F.c;r=F.r;}if(F.home!==undefined)home=F.home;
  left.splice(left.indexOf(home),1);const n=2+Math.floor(q()*4),kinds=[home];while(kinds.length<n)kinds.push(pick(left));
  const sites=[{c:c+(q()-.5)*3,r:r+(q()-.5)*3,k:home,w:.80}],m=n+Math.floor(q()*2.6);
  for(let i=1;i<m;i++){   /* следующая земля ложится туда, где до прежних дальше всего */
    let best=null,bd=-1;for(let t=0;t<14;t++){const x=q()*COLS,y=q()*ROWS;let d=1e9;sites.forEach(s=>{d=Math.min(d,hyp(s.c-x,s.r-y)*(s===sites[0]?.8:1));});if(d>bd){bd=d;best=[x,y];}}
    sites.push({c:best[0],r:best[1],k:i<n?kinds[i]:kinds[Math.floor(q()*n)],w:.88+q()*.26});
  }
  const p=[q()*6.28,q()*6.28,q()*6.28,q()*6.28],map=new Uint8Array(COLS*ROWS);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
    const X=x+2.3*Math.sin(y*.36+p[0])+1.1*Math.sin(y*.95+x*.3+p[1]),Y=y+2.3*Math.sin(x*.39+p[2])+1.1*Math.sin(x*.9-y*.25+p[3]);let k=0,b=1e9;
    sites.forEach(s=>{const d=hyp(X-s.c,Y-s.r)*s.w;if(d<b){b=d;k=s.k;}});map[y*COLS+x]=k;}
  return {c:c,r:r,home:home,map:map};
}
/* до рельефа: место колокола и земли */
function worldPlace(seed){
  const w=worldPlan(seed);BELL.c=w.c;BELL.r=w.r;hasTaiga=hasDesert=false;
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
