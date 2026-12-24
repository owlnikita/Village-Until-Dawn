/* ---------- волки: приманить, прикормить, приручить ----------
   Псарня (TYPES.kennel) приманивает ближайшую стаю на опушку. Дикого волка касаются пальцем и бросают ему мясо:
   стая наедается, доверие растёт, и вожак уходит жить в псарню. Ручной волк — герой вида 'wolf' (HERO.wolf):
   ночью патрулирует и дерётся, днём отдыхает у псарни, на рассвете приносит добычу. */
const WOLF_NAMES=['Серый','Буран','Клык','Дымка','Вьюга','Гром','Тень','Искра','Ветер','Лапа','Уголёк','Север'];
const WOLF_NEED={peaceful:3,neutral:4,aggressive:5},WOLF_TEMP={peaceful:'миролюбивая',neutral:'настороженная',aggressive:'злая'};
const WOLF_CALM=70,WOLF_FOOD=6,WOLF_XP=10;
function wolfFeedCost(){return G.demon?{coin:8}:{food:10};}
function wolfLureCost(){return G.demon?{coin:12}:{food:15};}
function wolfGroup(id){return G.fauna?G.fauna.groups.find(g=>g.id===id&&g.sp==='wolf'&&g.active!==false)||null:null;}
function wolfPack(g){return G.fauna.animals.filter(a=>a.gid===g.id&&!a.away);}
function wolfSeen(a){return a.sp==='wolf'&&!a.away&&(ADM.reveal||!inFog(a.x,a.y));}
/* псарня со свободным местом; ближе к точке — лучше */
function wolfHome(x,y){let best=null,bd=1e9;G.buildings.forEach(b=>{if(b.type!=='kennel'||heroCount(b)>=heroCap(b))return;const d=dist(x,y,ex(b),bcy(b));if(d<bd){bd=d;best=b;}});return best;}
/* сила ручного волка: опыт (+5% за пережитую ночь, до +50%) и стая рядом (+10% за каждого, до +30%) */
function wolfMul(h){
  let n=0;for(let i=0;i<G.heroes.length;i++){const o=G.heroes[i];if(o!==h&&o.kind==='wolf'&&!o.dead&&dist(o.x,o.y,h.x,h.y)<95)n++;}
  return (1+.05*Math.min(WOLF_XP,h.xp||0))*(1+.1*Math.min(3,n));
}
/* волк не погибает, пока стоит его псарня: раненый уходит отлежаться до рассвета */
function wolfDown(h){h.down=1;h.in=1;h.hp=1;h.lick=0;dust(h.x,h.y-8,'#c9d6e4',12);AUD.play('howl',{v:.6});popText(h.x,h.y-34,'Ранен','#ffb0a0');}
/* сильно побитый сам отбегает к псарне и быстро приходит в себя */
function wolfLick(h,bx,by,def,dt){
  if(h.exp)return false;if(!h.lick){if(h.hp>h.maxHp*.3)return false;h.lick=1;popText(h.x,h.y-30,'Отходит','#cfe0ff');}
  if(dist(h.x,h.y,bx,by+14)>16){moveTo(h,bx,by+14,def.sp*1.1,dt);h.moving=true;}else{h.hp=Math.min(h.maxHp,h.hp+h.maxHp*.07*dt);if(h.hp>=h.maxHp*.75)h.lick=0;}
  return true;
}
/* укус: быстрых и стрелков волк рвёт сильнее, а если врагов много, стая воет и обращает их в бегство */
const WOLF_PREY={gnaw:1,hound:1,shade:1,frostb:1,skel:1,necro:1,spid:1};
function wolfBite(h,m){
  if(!(G.howl>G.tt)){let n=0;G.mobs.forEach(o=>{if(!o.dead&&!o.guard&&dist(o.x,o.y,h.x,h.y)<95)n++;});if(n>=4){G.howl=G.tt+28;AUD.play('howl');fxPulse(h.x,h.y,105,'#cfe0ff');G.mobs.forEach(o=>{if(!o.dead&&!o.guard&&!o.def.boss&&dist(o.x,o.y,h.x,h.y)<105){o.fear=Math.max(o.fear||0,2.4);o.target=null;}});}}
  return WOLF_PREY[m.type]?1.7:1;
}
/* приманка: ближайшая стая переселяется на видимую опушку в 4–6 клетках от псарни и на время добреет */
function lureWolves(b){
  if(!b||b.type!=='kennel')return;
  if(hideTime()||G.t>DUSK-8){AUD.play('deny');toast('Сейчас волки не придут: приманивайте с утра','warn',1800);return;}
  const F=G.fauna,c=wolfLureCost();
  if(F.groups.some(g=>g.sp==='wolf'&&g.lured)){toast('Стая уже идёт на запах: ищите её возле псарни','warn',2000);return;}
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  const bx=ex(b),by=bcy(b);let spot=null,sd=1e9;fogGridSync();
  let g=null,gd=1e9;F.groups.forEach(o=>{if(o.sp!=='wolf'||o.active===false)return;const d=dist(o.x,o.y,bx,by);if(d<gd&&F.animals.some(a=>a.gid===o.id)){gd=d;g=o;}});
  const ax=g?g.x:bx+rnd(-1,1),ay=g?g.y:by+rnd(-1,1);
  for(let r=1;r<ROWS-1;r++)for(let q=1;q<COLS-1;q++){
    const x=q*S+S/2,y=r*S+S/2,d=dist(x,y,bx,by);if(d<3.4*S||d>6.6*S||!faCellOK(x,y)||(!ADM.reveal&&inFog(x,y)))continue;
    let nb=1e9;G.buildings.forEach(o=>{nb=Math.min(nb,dist(x,y,ex(o),bcy(o)));});if(nb<1.7*S)continue;
    const s=dist(x,y,ax,ay)+Math.random()*60;if(s<sd){sd=s;spot=[x,y];}
  }
  if(!spot){AUD.play('deny');toast('Рядом с псарней нет открытой опушки. Рассейте туман или освободите место.','warn',2600);return;}
  pay(c);
  if(!g){   /* диких стай не осталось: из дальнего леса приходит новая */
    g={id:F.gid++,sp:'wolf',biome:'forest',x:spot[0],y:spot[1],R:3*S,roll:0,active:true,state:'roam',wait:0,tx:0,ty:0,temper:'neutral',hunger:0,prov:0,fear:0,coolT:0,scanT:0,size0:3};
    F.groups.push(g);for(let i=0;i<g.size0;i++)faAdd(g);
  }
  if(!g.lured){g.hx=g.x;g.hy=g.y;g.hR=g.R;}
  /* пока стаю никто не видит, она успевает подойти к самой кромке тумана */
  const ms=wolfPack(g),hid=!ms.some(wolfSeen);
  if(hid){
    const a=Math.atan2(spot[1]-by,spot[0]-bx);let x=spot[0],y=spot[1];
    for(let i=0;i<26;i++){const nx=spot[0]+Math.cos(a)*i*20,ny=spot[1]+Math.sin(a)*i*20;if(!faCellOK(nx,ny))continue;x=nx;y=ny;if(inFog(x,y))break;}
    ms.forEach(m=>{const nx=x+rnd(-22,22),ny=y+rnd(-22,22),ok=faCellOK(nx,ny);m.x=ok?nx:x;m.y=ok?ny:y;m._px=undefined;m._v=null;m.stuck=0;});
  }
  g.x=g.tx=spot[0];g.y=g.ty=spot[1];g.R=1.6*S;g.lured=true;g.calmT=WOLF_CALM;g.state='roam';g.go=true;g.wait=9;g.prov=0;g.fear=0;
  AUD.play('howl');dust(bx,by-10,'#c8583c',8);
  toast('Стая почуяла мясо и вышла на опушку. Коснитесь волка, чтобы подкормить!','good',4200);refreshUi(true);
}
/* прикормка: стая бежит к мясу и ест (обычное состояние 'feast'), в конце растёт доверие */
function feedWolf(g){
  if(!g||g.fed)return;const c=wolfFeedCost(),ms=wolfPack(g).filter(wolfSeen);if(!ms.length)return;
  if(!canAfford(c)){AUD.play('deny');toast('Не хватает: '+missingList(c),'warn',1800);return;}
  pay(c);const m=ms[0];g.state='feast';g.feastT=5.5;g.fxx=m.x+rnd(-12,12);g.fyy=m.y+16;if(!faCellOK(g.fxx,g.fyy)){g.fxx=m.x;g.fyy=m.y;}
  g.fed=true;g.fedDay=true;g.prov=0;g.fear=0;g.hunger=0;g.calmT=Math.max(g.calmT||0,WOLF_CALM);ms.forEach(a=>{a.hostile=0;a.alert=0;});
  AUD.play('tick');dust(g.fxx,g.fyy-4,'#c8583c',6);refreshUi(true);
}
function wolfFed(g){
  g.fed=false;g.trust=Math.min(WOLF_NEED[g.temper]||4,(g.trust||0)+1);const ms=wolfPack(g);if(!ms.length)return;
  ms.forEach(a=>{popText(a.x,a.y-22,'♥','#ff8fa8');});AUD.play('pet');
  if(g.trust>=(WOLF_NEED[g.temper]||4))tameWolf(g,ms);
  refreshUi(true);
}
function tameWolf(g,ms){
  const m=ms[0],b=wolfHome(m.x,m.y);
  if(!b){toast(G.buildings.some(o=>o.type==='kennel')?'Волк готов пойти с вами, но в псарне нет места: улучшите её или постройте ещё одну':'Волк готов пойти с вами: постройте псарню, и подкормите его ещё раз','warn',4200);g.trust=(WOLF_NEED[g.temper]||4)-1;return;}
  let a=m,bd=1e9;ms.forEach(o=>{const d=dist(o.x,o.y,ex(b),bcy(b));if(d<bd){bd=d;a=o;}});
  killAnimal(a,'tame');
  const used=G.heroes.map(h=>h.name),free=WOLF_NAMES.filter(n=>used.indexOf(n)<0),h=addHero(b,'wolf');
  h.x=a.x;h.y=a.y;h.xp=0;h.name=(free.length?free:WOLF_NAMES)[Math.floor(Math.random()*(free.length||WOLF_NAMES.length))];
  h._v=a._v;if(h._v)h._v.clip=null;
  g.trust=Math.max(0,(WOLF_NEED[g.temper]||4)-2);if(g.gone&&G.selWolf===g.id)G.selWolf=0;
  for(let i=0;i<7;i++)popText(h.x+rnd(-16,16),h.y-14-i*4,'♥',i%2?'#ff8fa8':'#ffd27a');
  AUD.play('howl');toast(h.name+' теперь с вами! Ручной волк живёт в псарне и стережёт деревню по ночам.','good',4600);achEvent('tame');
}
function petWolf(h){
  h.petT=2.2;for(let i=0;i<3;i++)popText(h.x+rnd(-10,10),h.y-18-i*7,'♥','#ff8fa8');popText(h.x,h.y-44,h.name||'Волк','#ffe3b0');AUD.play(Math.random()<.35?'howl':'pet');
}
/* днём волк отдыхает у псарни: то лежит, то обходит её кругом */
function wolfRest(h,bx,by,def,dt){
  if(h.petT>0){h.petT-=dt;return;}
  h.rt=(h.rt||0)-dt;if(h.rt<=0||h.rx===undefined){h.rt=rnd(3,9);const a=Math.random()*6.283,r=rnd(26,58);h.rx=bx+Math.cos(a)*r;h.ry_=by+8+Math.sin(a)*r*.8;}
  if(dist(h.x,h.y,h.rx,h.ry_)>5){moveTo(h,h.rx,h.ry_,def.sp*(dist(h.x,h.y,bx,by)>110?.9:.34),dt);h.moving=true;}
}
/* рассвет: добыча от ручных волков, опыт, дикие стаи без угощения остывают */
function wolfDawn(){
  const w=G.heroes.filter(h=>h.kind==='wolf'&&!h.dead);
  w.forEach(h=>{h.xp=Math.min(WOLF_XP,(h.xp||0)+1);h.down=0;h.lick=0;h.in=0;h.maxHp=Math.round(HERO.wolf.hp*(1+.06*h.xp));h.hp=h.maxHp;if(h.exp)return;const f=WOLF_FOOD+h.xp;if(!G.demon){G.res.food+=f;popText(h.x,h.y-26,'+'+f+' еды','#9be04a');}
    if(Math.random()<.22){const k=BIOMES[WORLD.home].rare||'coin',q=k==='coin'?6+G.day:2;G.res[k]=(G.res[k]||0)+q;popText(h.x,h.y-44,'Нашёл: +'+q+' '+RES_RU[k],'#ffe0a0');}});
  if(G.fauna)G.fauna.groups.forEach(g=>{if(g.sp!=='wolf')return;if(g.trust>0&&!g.fedDay)g.trust--;g.fedDay=false;});
}
/* карточка дикой стаи */
function wolfPanel(g){
  const need=WOLF_NEED[g.temper]||4,tr=g.trust||0,n=wolfPack(g).length,c=wolfFeedCost(),hm=G.buildings.some(b=>b.type==='kennel'),fr=!!wolfHome(0,0);
  const set=(id,t)=>{const e=$(id);if(e.textContent!==t)e.textContent=t;};
  set('wName','Волчья стая');set('wCnt',n+' '+(n===1?'волк':n<5?'волка':'волков'));
  setHtml($('wHearts'),'<i>'+'♥'.repeat(tr)+'</i>'+'♥'.repeat(Math.max(0,need-tr)));
  setHtml($('wInfo'),'Стая '+(WOLF_TEMP[g.temper]||'')+'. '+(g.fed?'Волки едят, не спугните их.':'Угощайте стаю, пока сердца не заполнятся: тогда один волк уйдёт с вами.')+(hm?(fr?'':' <b>В псарне нет места.</b>'):' <b>Нужна псарня.</b>'));
  $('wFeed').disabled=!!g.fed||!canAfford(c);setHtml($('wFeedC'),g.fed?'едят…':costHtml(c));
}
