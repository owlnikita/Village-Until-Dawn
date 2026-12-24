/* ====================== ФАУНА ======================
   Основа для животных. Чтобы добавить вид, достаточно:
   1) описать его в FAUNA: поведение (behavior: 'herd' для травоядных стад, 'pack' для хищных стай), где живёт (habitat: биом → число групп),
      когда бывает (seasons: сезон → доля групп, присутствующих в этот сезон), размер группы, скорость, зрение, кого боится (fear) и на кого охотится (prey);
   2) нарисовать его в FAUNA_DRAW.
   Группы появляются при создании мира по сидy карты (биомы: 'forest' лес, 'taiga' тайга, 'desert' пустыня, 'swamp' болото), настрой хищников задаётся тоже при создании мира и не меняется.
   Новое поведение: добавить функцию в FAUNA_BEH и указать её имя в behavior. */
const FAUNA={
  deer:{name:'Олень',behavior:'herd',
    habitat:{forest:{groups:[3,4]},taiga:{groups:[2,3]},shroom:{groups:[1,2]},crystal:{groups:[1,2]}},
    seasons:{summer:1,autumn:0.85,winter:0.7},
    size:[3,5],hp:14,walk:13,run:46,sight:130,fear:['wolf'],humanFear:80,minBell:8,maxBell:18,roam:5,regenDays:2},
  wolf:{name:'Волк',behavior:'pack',
    habitat:{forest:{groups:[1,2]},taiga:{groups:[1,2]},crystal:{groups:[1,1]}},
    seasons:{summer:0.85,autumn:0.92,winter:1},
    size:[2,4],hp:26,walk:16,run:44,sight:150,prey:['deer'],bite:4,biteCd:1.1,hungerTime:400,huntAt:0.5,
    tempers:{peaceful:3,neutral:4,aggressive:3},minBell:10,maxBell:17,anchor:5,roam:5,regenDays:3},
  /* верблюды бродят по пустыне, никого не трогают; крокодил живёт в болоте и кусает тех, кто подошёл */
  camel:{name:'Верблюд',behavior:'herd',habitat:{desert:{groups:[2,3]}},seasons:{summer:1,autumn:1,winter:1},
    size:[2,3],hp:20,walk:11,run:38,sight:110,fear:['wolf'],humanFear:45,minBell:9,maxBell:26,roam:4,regenDays:3},
  croc:{name:'Крокодил',behavior:'pack',habitat:{swamp:{groups:[2,3]}},seasons:{summer:1,autumn:1,winter:0},
    size:[1,2],hp:42,walk:9,run:30,sight:85,prey:[],bite:6,biteCd:1.4,hungerTime:400,huntAt:2,tempers:{neutral:3,aggressive:2},minBell:10,maxBell:26,roam:3,regenDays:4},
  /* живая тыква: бродит по лесам днём (ночью прячется), только осенью. Тап по ней = тык: 3 тыка и она лопается, давая 1 еды.
     Никого не боится и никого не трогает. renew: группа не вымирает, а каждый рассвет восстанавливается. */
  pumpkin:{name:'Тыква',behavior:'gourd',
    habitat:{forest:{groups:[6,8]}},
    seasons:{summer:0,autumn:1,winter:0},
    size:[2,4],hp:3,walk:11,run:42,sight:0,fear:[],humanFear:0,minBell:6,maxBell:22,gap:4,roam:4,regenDays:1,renew:true},
  /* дерево-мимик: только осенью. Притворяется обычным деревом (занимает клетку настоящего дерева, у него те же цвета).
     Если рядом (alarm px) стоят постройки игрока, потихоньку крадётся в туман. Рубится только с улучшением «Топор и кирка» (как дерево):
     после первого же удара раскрывается и быстро убегает в туман, пока его не добьют (hp ударов; башни стреляют по бегущему). Добыча: 12 дерева.
     disguise: стоит на клетке дерева; renew+regenChance: после побега или гибели иногда «вырастает» заново на рассвете. */
  mimic:{name:'Мимик',behavior:'mimic',disguise:true,
    habitat:{forest:{groups:[3,4]}},
    seasons:{summer:0,autumn:1,winter:0},
    size:[1,1],hp:5,walk:9,run:64,sight:0,fear:[],humanFear:0,minBell:7,maxBell:16,gap:5,roam:3,regenDays:1,renew:true,regenChance:0.35,alarm:180,reward:12,
    onKill:(a,cause)=>mimicOnKill(a,cause)}
};
/* лес: клетка с густыми деревьями; 1 лес, 2 тайга. Считается при создании карты */
const forestB=[];
const BIOME_ID={forest:1,taiga:2,desert:3,swamp:4,ash:6,shroom:7,crystal:8};
function faBiome(c,r){return biome[r][c]?2+biome[r][c]:forestB[r][c];}
function computeForest(){
  for(let r=0;r<ROWS;r++){forestB[r]=[];for(let c=0;c<COLS;c++){
    let n=0;
    if(!hill[r][c]&&!waterT[r][c])for(let y=r-2;y<=r+2;y++)for(let x=c-2;x<=c+2;x++)if(y>=0&&y<ROWS&&x>=0&&x<COLS&&(decor[y][x]===1||decor[y][x]===3))n++;
    forestB[r][c]=(n>=6&&!hill[r][c]&&!waterT[r][c])?(taiga[r][c]?2:1):0;
  }}
}
/* какие виды живут в биоме в данный сезон: [{id, share}] */
function faunaFor(biome,season){
  const out=[];
  Object.keys(FAUNA).forEach(id=>{const d=FAUNA[id];if(!d.habitat[biome])return;const s=d.seasons&&d.seasons[season]!==undefined?d.seasons[season]:1;if(s>0)out.push({id:id,share:s});});
  return out;
}
function faPickTemper(def,rng){
  const t=def.tempers;if(!t)return null;
  let sum=0;Object.keys(t).forEach(k=>sum+=t[k]);let v=rng()*sum;
  for(const k of Object.keys(t)){v-=t[k];if(v<=0)return k;}return Object.keys(t)[0];
}
/* мимик занимает клетку настоящего дерева (дерево убираем, мимик рисуется вместо него) */
function faAddDisguised(g,def,r){
  const F=G.fauna,c0=tcol(g.x),r0=trow(g.y),R=Math.ceil(g.R/S)+1,tc=[];
  for(let rr=Math.max(1,r0-R);rr<=Math.min(ROWS-2,r0+R);rr++)for(let cc=Math.max(1,c0-R);cc<=Math.min(COLS-2,c0+R);cc++){
    if(decor[rr][cc]===1&&!taiga[rr][cc]&&!hill[rr][cc]&&!buildingAt(cc,rr))tc.push([cc,rr]);
  }
  if(!tc.length)return null;
  const q=tc[Math.floor(r()*tc.length)];
  const a={id:F.uid++,sp:g.sp,gid:g.id,x:q[0]*S+S/2,y:q[1]*S+S-2,hp:def.hp,dir:1,ph:r()*6,st:'idle',ox:0,oy:0,cd:0,flash:0,hostile:0,alert:0,mv:0,away:g.active===false,home:[q[0],q[1]],v:tvar[q[1]][q[0]],rev:false,fleeing:false,seen:false};
  if(!a.away)cutDecor(q[0],q[1],true);
  F.animals.push(a);return a;
}
function mimicClaim(a){if(a.home&&decor[a.home[1]][a.home[0]]===1)cutDecor(a.home[0],a.home[1],true);}   /* после загрузки дерево на месте мимика возвращается: убираем */
function mimicRestore(a){   /* мимик ушёл на зиму: на его месте снова растёт дерево */
  if(!a.home)return;
  const c=a.home[0],r=a.home[1],k=r*COLS+c;
  if(decor[r][c]||buildingAt(c,r)||G.env.cut.indexOf(k)>=0)return;
  decor[r][c]=1;
  let i=0;while(i<DECOR.length&&(DECOR[i].r<r||(DECOR[i].r===r&&DECOR[i].c<c)))i++;
  decorVer++;DECOR.splice(i,0,{c:c,r:r,d:1,v:tvar[r][c]});
}
function mimicOnKill(a,cause){
  if(a.home){const k=a.home[1]*COLS+a.home[0];if(G.env.cut.indexOf(k)<0)G.env.cut.push(k);}   /* на месте остаётся пустая клетка (как срубленное дерево) */
  if(cause==='escape')return;
  const w=FAUNA.mimic.reward;G.res.wood+=w;
  popText(a.x,a.y-40,'+'+w+' дерева','#d9b27a');
  dust(a.x,a.y-16,'#8a6238',12);dust(a.x,a.y-22,'#e0902c',10);
  AUD.play('felled');toast('Дерево-мимик повержен: +'+w+' дерева','good',2400);refreshUi(true);
}
function faAdd(g,rng){
  const F=G.fauna,def=FAUNA[g.sp],r=rng||Math.random;
  if(def.disguise)return faAddDisguised(g,def,r);
  for(let i=0;i<12;i++){
    const ang=r()*6.283,rad=r()*S*2.5,x=g.x+Math.cos(ang)*rad,y=g.y+Math.sin(ang)*rad;
    if(!faCellOK(x,y))continue;
    const a={id:F.uid++,sp:g.sp,gid:g.id,x:x,y:y,hp:def.hp,dir:r()<0.5?-1:1,ph:r()*6,st:'idle',ox:(r()-0.5)*36,oy:(r()-0.5)*26,cd:0,flash:0,hostile:0,alert:0,mv:0,away:g.active===false};
    F.animals.push(a);return a;
  }
  return null;
}
function faCellOK(x,y){
  if(x<S||x>W-S||y<S*1.5||y>H-S)return false;
  const c=tcol(x),r=trow(y);
  return !waterT[r][c]&&!hill[r][c]&&!buildingAt(c,r);
}
function faSpawnSpecies(F,sp,rng,cells){
  const def=FAUNA[sp];
  Object.keys(def.habitat).forEach(bn=>{
    const bid=BIOME_ID[bn]||0,pool=cells[bid];if(!pool||!pool.length)return;
    const gr=def.habitat[bn].groups,n=gr[0]+Math.floor(rng()*(gr[1]-gr[0]+1));
    for(let k=0;k<n;k++){
      let spot=null;
      /* хищники селятся рядом со стадами добычи (anchor клеток), чтобы звери встречались; иначе в любом лесу в пределах maxBell от колокола */
      const prey=def.prey?F.groups.filter(g=>def.prey.indexOf(g.sp)>=0):[];
      for(let t=0;t<120&&!spot;t++){
        const cc=pool[Math.floor(rng()*pool.length)],db=dist(cc[0],cc[1],BELL.c,BELL.r);
        if(db<def.minBell||db>(def.maxBell||99))continue;
        if(F.groups.some(g=>g.sp===sp&&dist(cc[0]*S,cc[1]*S,g.x,g.y)<(def.gap||7)*S))continue;   /* gap: минимум клеток между группами одного вида */
        if(t<80&&prey.length&&def.anchor&&!prey.some(g=>dist(cc[0]*S,cc[1]*S,g.x,g.y)<def.anchor*S))continue;
        spot=cc;
      }
      if(!spot)continue;
      const g={id:F.gid++,sp:sp,biome:bn,x:spot[0]*S+S/2,y:spot[1]*S+S/2,R:def.roam*S,roll:(F.groups.some(x=>x.sp===sp)?rng():0),active:undefined,state:'roam',wait:0,tx:0,ty:0,
        temper:faPickTemper(def,rng),hunger:rng()*0.3,prov:0,fear:0,coolT:0,scanT:0,size0:def.size[0]+Math.floor(rng()*(def.size[1]-def.size[0]+1))};
      if(F.season){const share=def.seasons&&def.seasons[F.season]!==undefined?def.seasons[F.season]:1;g.active=g.roll<share;}   /* дозаселение в уже идущей игре: сразу по текущему сезону */
      g.tx=g.x;g.ty=g.y;F.groups.push(g);
      for(let i=0;i<g.size0;i++)faAdd(g,rng);
    }
  });
}
function faCells(){
  const cells={1:[],2:[],3:[],4:[],5:[],6:[],7:[],8:[]};
  for(let r=2;r<ROWS-2;r++)for(let c=2;c<COLS-2;c++){const q=faBiome(c,r);if(q&&!waterT[r][c]&&!hill[r][c])cells[q].push([c,r]);}
  return cells;
}
function spawnFauna(){
  const rng=mulberry(((G.seed|0)^0xFA17A)>>>0);
  const F=G.fauna={groups:[],animals:[],uid:1,gid:1,season:null,known:Object.keys(FAUNA)};
  const cells=faCells();
  Object.keys(FAUNA).forEach(sp=>faSpawnSpecies(F,sp,rng,cells));
}
/* старые сохранения: виды, добавленные позже (тыквы), селим при загрузке отдельным генератором, не трогая остальных */
function faEnsureSpecies(){
  const F=G.fauna;if(!F)return;
  const known=F.known||['deer','wolf'];
  const miss=Object.keys(FAUNA).filter(sp=>known.indexOf(sp)<0);
  if(!miss.length)return;
  const cells=faCells();
  miss.forEach(sp=>{
    let h=0;for(let i=0;i<sp.length;i++)h=(h*31+sp.charCodeAt(i))|0;
    faSpawnSpecies(F,sp,mulberry(((G.seed|0)^0xFA17A^h)>>>0),cells);
  });
  F.known=Object.keys(FAUNA);
}
/* ---- движение ---- */
function faOK(x0,y0,x1,y1){
  if(x1<8||x1>W-8||y1<S||y1>H-8)return false;
  const b1=buildingAt(tcol(x1),trow(y1));
  if(b1&&!buildingAt(tcol(x0),trow(y0)))return false;
  return moveOK(x0,y0,x1,y1,false);
}
function faStep(a,tx,ty,sp,dt){
  const dx=tx-a.x,dy=ty-a.y,d=hyp(dx,dy);a.mv=0;
  if(d<2)return true;
  const st=Math.min(d,sp*dt),nx=a.x+dx/d*st,ny=a.y+dy/d*st;
  if(faOK(a.x,a.y,nx,ny)){a.x=nx;a.y=ny;}
  else if(faOK(a.x,a.y,nx,a.y)){a.x=nx;}
  else if(faOK(a.x,a.y,a.x,ny)){a.y=ny;}
  else{a.stuck=(a.stuck||0)+dt;return d<6;}
  a.stuck=0;a.mv=1;a.ph+=dt*(sp>30?16:9);if(Math.abs(dx)>0.5)a.dir=dx>0?1:-1;
  return d<=st+0.5;
}
function faWander(g){
  for(let i=0;i<10;i++){
    const ang=Math.random()*6.283,rad=Math.sqrt(Math.random())*g.R,x=g.x+Math.cos(ang)*rad,y=g.y+Math.sin(ang)*rad;
    if(!faCellOK(x,y))continue;
    const c=tcol(x),r=trow(y);
    if(i<7&&(BIOME_ID[g.biome]>2?faBiome(c,r)!==BIOME_ID[g.biome]:!forestB[r][c]))continue;
    g.tx=x;g.ty=y;return;
  }
  g.tx=g.x;g.ty=g.y;
}
function faCenter(ms){let x=0,y=0;ms.forEach(a=>{x+=a.x;y+=a.y;});return {x:x/ms.length,y:y/ms.length};}
function faMoveGroup(g,ms,sp,dt,tx,ty){
  let arrived=true;
  ms.forEach(a=>{
    if(a.stuck>1.5){a.stuck=0;faWander(g);}
    const r=faStep(a,tx+a.ox,ty+a.oy,sp,dt);if(!r)arrived=false;
    a.st=a.mv?(sp>30?'run':'walk'):'idle';
  });
  return arrived;
}
/* ---- поведения ---- */
const FAUNA_BEH={
  /* стадо травоядных: пасётся в своих угодьях, при опасности убегает всем стадом */
  herd(g,ms,dt,def,ctx){
    g.scanT-=dt;
    if(g.scanT<=0){
      g.scanT=0.3;let tx=0,ty=0,n=0;
      ms.forEach(a=>{
        ctx.threats.forEach(w=>{if(def.fear.indexOf(w.sp)>=0&&dist(a.x,a.y,w.x,w.y)<def.sight*0.8){tx+=w.x;ty+=w.y;n++;}});
        ctx.hum.forEach(h=>{if(dist(a.x,a.y,h.x,h.y)<def.humanFear){tx+=h.x;ty+=h.y;n++;}});
        ctx.mobs.forEach(m=>{if(dist(a.x,a.y,m.x,m.y)<def.humanFear+20){tx+=m.x;ty+=m.y;n++;}});
      });
      if(n>0){
        const c=faCenter(ms),thx=tx/n,thy=ty/n,d=Math.max(1,dist(c.x,c.y,thx,thy));
        let fx=c.x+(c.x-thx)/d*150,fy=c.y+(c.y-thy)/d*150;
        if(dist(fx,fy,g.x,g.y)>g.R*1.9){fx=g.x;fy=g.y;}
        g.fx=fx;g.fy=fy;g.state='flee';g.fleeT=2.5;
      }
    }
    if(g.state==='flee'){
      g.fleeT-=dt;faMoveGroup(g,ms,def.run,dt,g.fx,g.fy);
      if(g.fleeT<=0){g.state='roam';g.wait=rnd(2,5);}
      return;
    }
    g.wait-=dt;
    if(g.wait<=0){faWander(g);g.wait=rnd(7,15);g.go=true;}
    if(g.go){if(faMoveGroup(g,ms,def.walk,dt,g.tx,g.ty))g.go=false;}
    else ms.forEach(a=>{a.st='graze';a.mv=0;});
  },
  /* тыквы: неспешно бродят группой по лесу; потыканная тыква убегает от места тыка и ненадолго остаётся одна */
  gourd(g,ms,dt,def,ctx){
    const calm=[];
    ms.forEach(a=>{
      if(a.fleeT>0){a.fleeT-=dt;faStep(a,a.fx,a.fy,def.run,dt);a.st='run';}
      else calm.push(a);
    });
    if(!calm.length)return;
    g.wait-=dt;
    if(g.wait<=0){faWander(g);g.wait=rnd(3,8);g.go=true;}
    if(g.go){if(faMoveGroup(g,calm,def.walk,dt,g.tx,g.ty))g.go=false;}
    else calm.forEach(a=>{a.st='idle';a.mv=0;});
  },
  /* мимик: стоит как дерево; пока постройки игрока ближе alarm px, крадётся к ближайшему туману (направление ищем лучами);
     раскрытый ударом (fleeing) бежит туда же быстро; дойдя до тумана, исчезает; пока бежит, по нему стреляют башни (hostile) */
  mimic(g,ms,dt,def,ctx){
    ms.forEach(a=>{
      if(!a.home)return;
      a.hostile=Math.max(0,a.hostile-dt);
      let nb=null,nd=1e9;
      G.buildings.forEach(b=>{const d=dist(a.x,a.y,ex(b),bcy(b));if(d<nd){nd=d;nb=b;}});
      if(!ADM.reveal&&inFog(a.x,a.y)){if(a.seen&&(a.fleeing||nd<=def.alarm)){killAnimal(a,'escape');return;}}else a.seen=true;
      if(!a.fleeing&&nd>def.alarm){a.st='idle';a.mv=0;return;}
      a.dirT=(a.dirT||0)-dt;
      if(a.dirT<=0||a.ux===undefined){a.dirT=1.5;mimicPickDir(a,nb);}
      const sp=a.fleeing?def.run:def.walk;
      faStep(a,a.x+a.ux*160,a.y+a.uy*160,sp,dt);
      a.st=a.fleeing?'run':'walk';
      if(a.fleeing){a.hostile=2;a.fleeT-=dt;if(a.fleeT<=0)a.fleeing=false;}
      if(a.stuck>0.5){a.stuck=0;a.dirT=0;a.rnd=(a.rnd||0)+1;}   /* упёрся: выбрать другое направление */
    });
  },
  /* стая хищников: бродит, охотится по голоду, ведёт себя с людьми по настрою (peaceful / neutral / aggressive) */
  pack(g,ms,dt,def,ctx){
    g.hunger=Math.min(1,(g.hunger||0)+dt/def.hungerTime);
    g.coolT=Math.max(0,g.coolT-dt);g.prov=Math.max(0,g.prov-dt);g.fear=Math.max(0,g.fear-dt);
    if(g.calmT>0){g.calmT-=dt;if(g.calmT<=0&&g.lured){g.lured=false;g.x=g.hx;g.y=g.hy;g.R=g.hR;g.wait=0;}}   /* приманенная стая уходит домой */
    ms.forEach(a=>{a.cd=Math.max(0,a.cd-dt);a.hostile=Math.max(0,a.hostile-dt);a.alert=Math.max(0,a.alert-dt);});
    const lead=ms[0],c=faCenter(ms);
    const leash=(x,y)=>dist(x,y,g.x,g.y)<g.R+4*S;
    g.scanT-=dt;
    if(g.scanT<=0){
      g.scanT=0.35;
      let hn=null,hd=1e9;
      ctx.hum.forEach(h=>{let d=1e9;ms.forEach(m=>{const q=dist(m.x,m.y,h.x,h.y);if(q<d)d=q;});if(d<hd){hd=d;hn=h;}});   /* расстояние от ближайшего зверя стаи */
      if(g.calmT>0){hn=null;hd=1e9;if(g.state==='attack')g.state='roam';}   /* сытая стая людей не трогает и не боится */
      g.hd=hd;g.hnX=hn?hn.x:0;g.hnY=hn?hn.y:0;
      if(g.state==='attack'&&g.temper==='neutral'&&g.prov<=0){g.state='roam';g.coolT=6;}   /* нейтральные успокаиваются, когда злость прошла */
      if(g.fear>0){g.state='retreat';}
      else if(g.state==='feast'){}
      else if(hn&&g.temper==='aggressive'&&hd<def.sight*0.95&&leash(hn.x,hn.y)){g.state='attack';g.tk=hn.v?'v':'h';g.tid=hn.v?hn.v.id:hn.h.id;}
      else if(hn&&g.temper==='neutral'&&g.prov>0&&hd<def.sight*1.1&&leash(hn.x,hn.y)){g.state='attack';g.tk=hn.v?'v':'h';g.tid=hn.v?hn.v.id:hn.h.id;}
      else if(hn&&g.temper==='neutral'&&hd<55&&g.state!=='attack'){if(g.state!=='warn'){g.warnT=0;}g.state='warn';}
      else if(hn&&g.temper==='peaceful'&&hd<110){g.state='shy';}
      else if(g.state==='warn'||g.state==='shy'||g.state==='retreat'){g.state='roam';g.warnT=0;}
      else if(g.state==='attack'&&!(hn&&hd<def.sight*1.8)){g.state='roam';g.coolT=6;}
      if((g.state==='roam'||g.state==='idle')&&g.hunger>=def.huntAt&&g.coolT<=0){
        let best=null,bd=1e9;
        ctx.preys.forEach(p=>{
          if(def.prey.indexOf(p.sp)<0)return;
          const pg=ctx.groupOf[p.gid];if(!pg||(ctx.count[p.gid]||0)<=2)return;
          const d=dist(lead.x,lead.y,p.x,p.y);if(d<def.sight&&d<bd){bd=d;best=p;}
        });
        if(best){g.state='hunt';g.pid=best.id;g.huntT=10;}
      }
    }
    switch(g.state){
      case 'attack':{
        const t=g.tk==='v'?G.villagers.find(v=>v.id===g.tid):G.heroes.find(h=>h.id===g.tid&&!h.dead);
        if(!t||t.state==='hide'||t.state==='tower'||!leash(t.x,t.y)){g.state='roam';g.coolT=6;break;}
        ms.forEach(a=>{
          const d=dist(a.x,a.y,t.x,t.y);a.alert=1;
          if(d>8)faStep(a,t.x,t.y,def.run,dt);else{a.mv=0;}
          a.st=a.mv?'run':'idle';
          if(d<=11&&a.cd<=0){a.cd=def.biteCd;if(g.tk==='v')hitVillager(t,def.bite);else hitHero(t,def.bite);}
          a.hostile=3;
        });
        break;}
      case 'warn':{
        g.warnT=(g.warnT||0)+dt;
        ms.forEach(a=>{a.mv=0;a.st='idle';a.alert=0.6;a.dir=(g.hnX>=a.x)?1:-1;});
        if(g.warnT>1.8){g.prov=14;}
        break;}
      case 'shy':case 'retreat':{
        let tx=g.x,ty=g.y;
        if(g.state==='shy'){const dd=Math.max(1,dist(c.x,c.y,g.hnX,g.hnY));tx=c.x+(c.x-g.hnX)/dd*120;ty=c.y+(c.y-g.hnY)/dd*120;if(dist(tx,ty,g.x,g.y)>g.R*1.8){tx=g.x;ty=g.y;}}
        faMoveGroup(g,ms,def.walk*1.6,dt,tx,ty);
        break;}
      case 'hunt':{
        const p=ctx.preys.find(x=>x.id===g.pid);
        g.huntT-=dt;
        if(!p||g.huntT<=0){g.state='roam';g.coolT=20;break;}
        let caught=false;
        ms.forEach(a=>{faStep(a,p.x+a.ox*0.2,p.y+a.oy*0.2,def.run,dt);a.st='run';a.alert=0.5;if(dist(a.x,a.y,p.x,p.y)<10)caught=true;});
        if(caught){killAnimal(p,'predator');g.state='feast';g.feastT=9;g.hunger=0;g.fxx=p.x;g.fyy=p.y;}
        break;}
      case 'feast':{
        g.feastT-=dt;
        ms.forEach(a=>{const d=faStep(a,g.fxx+a.ox*0.3,g.fyy+a.oy*0.3,def.walk,dt);a.st=a.mv?'walk':'eat';});
        if(g.feastT<=0){g.state='roam';if(g.fed)wolfFed(g);}
        break;}
      default:{
        g.wait-=dt;
        if(g.wait<=0){faWander(g);g.wait=rnd(6,14);g.go=true;}
        if(g.go){if(faMoveGroup(g,ms,g.lured?def.run*.8:def.walk,dt,g.tx,g.ty))g.go=false;}
        else ms.forEach(a=>{a.st='idle';a.mv=0;});
      }
    }
  }
};
function mimicPickDir(a,nb){
  let bd=1e9,bu=null;
  for(let k=0;k<16;k++){   /* 16 лучей: ближайший туман по свободному пути */
    const ang=k/16*6.283+(a.rnd||0)*0.4,ux=Math.cos(ang),uy=Math.sin(ang);
    let x=a.x,y=a.y,clear=true,hit=0;
    for(let d=16;d<=420;d+=16){
      const nx=a.x+ux*d,ny=a.y+uy*d;
      if(!faOK(x,y,nx,ny)){clear=false;break;}
      x=nx;y=ny;
      if(!ADM.reveal&&inFog(nx,ny)){hit=d;break;}
    }
    if(clear&&hit&&hit<bd){bd=hit;bu=[ux,uy];}
  }
  if(!bu){   /* туман не найден: просто прочь от ближайшей постройки */
    const ang=nb?Math.atan2(a.y-bcy(nb),a.x-ex(nb))+(a.rnd||0)*0.5:(a.rnd||0);
    bu=[Math.cos(ang),Math.sin(ang)];
  }
  a.ux=bu[0];a.uy=bu[1];
}
function killAnimal(a,cause){
  const F=G.fauna,i=F.animals.indexOf(a);if(i<0)return;
  F.animals.splice(i,1);const tame=cause==='tame';if(!tame)fxDeath('a',a);
  if(!tame){const fd=FAUNA[a.sp];if(fd&&fd.onKill)fd.onKill(a,cause);}
  {const C=FCTX,drop=l=>{const k=l?l.indexOf(a):-1;if(k>=0)l.splice(k,1);};drop(C.animals);drop(C.preys);drop(C.threats);drop(C.byG[a.gid]);if(C.count[a.gid])C.count[a.gid]--;}   /* убрать и из списков текущего кадра */
  if(!tame)dust(a.x,a.y-6,cause==='predator'?'#b03a2e':'#e8d9a8',cause==='predator'?10:6);
  const g=F.groups.find(x=>x.id===a.gid);
  if(g){if(!tame)g.fear=Math.max(g.fear,FAUNA[g.sp].behavior==='pack'?8:0);
    if(!F.animals.some(x=>x.gid===g.id)&&!FAUNA[g.sp].renew){g.gone=true;F.groups.splice(F.groups.indexOf(g),1);}}   /* вымерла вся группа (кроме возобновляемых) */
}
function hitAnimal(a,d){
  a.hp-=d;a.flash=0.1;
  const g=G.fauna.groups.find(x=>x.id===a.gid);if(g)g.prov=Math.max(g.prov,18);   /* ранение злит стаю */
  if(a.hp<=0)killAnimal(a,'hit');
}
/* присутствие групп по сезонам: у группы фиксированный жребий roll, и она бывает в сезоне, если roll < доля сезона */
function faSeasonSync(){
  const F=G.fauna;if(F.season===G.season)return;F.season=G.season;
  F.groups.forEach(g=>{
    const def=FAUNA[g.sp],share=def.seasons&&def.seasons[G.season]!==undefined?def.seasons[G.season]:1,act=g.roll<share;
    if(act===g.active)return;
    g.active=act;
    F.animals.forEach(a=>{
      if(a.gid!==g.id)return;
      a.away=!act;
      if(def.disguise){
        if(act){if(a.home){a.x=a.home[0]*S+S/2;a.y=a.home[1]*S+S-2;}a.rev=false;a.fleeing=false;a.hp=def.hp;a.seen=false;a.ux=undefined;mimicClaim(a);}
        else mimicRestore(a);
      }
      else if(act){a.x=g.x+(Math.random()-0.5)*60;a.y=g.y+(Math.random()-0.5)*40;if(!faCellOK(a.x,a.y)){a.x=g.x;a.y=g.y;}}
    });
    if(act){g.state='roam';g.go=false;g.wait=rnd(1,4);}
  });
}
/* реестр: кто чья угроза/добыча считается один раз (и заново, если в FAUNA добавили вид) */
let FA_THREAT={},FA_PREYSP={},FA_N=-1;
function faIndex(){
  const keys=Object.keys(FAUNA);if(keys.length===FA_N)return;
  FA_N=keys.length;FA_THREAT={};FA_PREYSP={};
  keys.forEach(k=>{(FAUNA[k].fear||[]).forEach(s=>{FA_THREAT[s]=1;});(FAUNA[k].prey||[]).forEach(s=>{FA_PREYSP[s]=1;});});
}
/* контекст кадра переиспользуется: массивы очищаются, а не создаются заново */
const FCTX={animals:[],hum:[],threats:[],preys:[],mobs:null,groupOf:[],count:[],byG:[],gs:[]};
const FHUM=[];
const faCmpX=(a,b)=>a.x-b.x;
/* группу, которую никто не видит и рядом с которой нет людей и монстров, считаем реже (4 раза в секунду крупным шагом) */
function faNear(ms,C){
  if(ADM.reveal)return true;
  for(let i=0;i<ms.length;i++){
    const a=ms[i];if(!inFog(a.x,a.y))return true;
    for(let j=0;j<C.hum.length;j++){const h=C.hum[j];if(Math.abs(h.x-a.x)<320&&Math.abs(h.y-a.y)<320)return true;}
    for(let j=0;j<C.mobs.length;j++){const m=C.mobs[j];if(Math.abs(m.x-a.x)<220&&Math.abs(m.y-a.y)<220)return true;}
  }
  return false;
}
/* тыквы выходят только днём: ночью прячутся (away), на рассвете появляются у своего места */
function faGourdSync(){
  const F=G.fauna,night=nightAlpha(G.t)>0.25;
  for(let i=0;i<F.animals.length;i++){
    const a=F.animals[i];if(a.sp==='mimic'){if(!a.away)mimicClaim(a);continue;}
    if(a.sp!=='pumpkin')continue;
    const g=F.groups.find(x=>x.id===a.gid);if(!g||g.active===false)continue;
    if(a.away===night)continue;
    a.away=night;
    if(night)dust(a.x,a.y-6,'#c4621a',4);
    else{a.x=g.x+(Math.random()-0.5)*70;a.y=g.y+(Math.random()-0.5)*50;if(!faCellOK(a.x,a.y)){a.x=g.x;a.y=g.y;}a.fleeT=0;}
  }
}
function updateFauna(dt){
  const F=G.fauna;if(!F)return;
  faSeasonSync();faGourdSync();faIndex();
  const C=FCTX,A=C.animals;
  A.length=0;C.threats.length=0;C.preys.length=0;C.hum.length=0;C.gs.length=0;
  for(let i=0;i<=F.gid;i++){const bk=C.byG[i];if(bk)bk.length=0;C.count[i]=0;C.groupOf[i]=null;}
  for(let i=0;i<F.animals.length;i++){
    const a=F.animals[i];if(a.away)continue;
    A.push(a);a.flash-=dt;
    (C.byG[a.gid]||(C.byG[a.gid]=[])).push(a);C.count[a.gid]=(C.count[a.gid]||0)+1;
    if(FA_THREAT[a.sp])C.threats.push(a);
    if(FA_PREYSP[a.sp])C.preys.push(a);
  }
  for(let i=0;i<F.groups.length;i++){const g=F.groups[i];C.groupOf[g.id]=g;C.gs.push(g);}
  let hn=0;
  for(let i=0;i<G.villagers.length;i++){const v=G.villagers[i];if(v.state==='hide'||v.state==='tower')continue;const o=FHUM[hn]||(FHUM[hn]={x:0,y:0,v:null,h:null});o.x=v.x;o.y=v.y;o.v=v;o.h=null;C.hum.push(o);hn++;}
  for(let i=0;i<G.heroes.length;i++){const e=G.heroes[i];if(e.dead||e.in||flyH(e))continue;const o=FHUM[hn]||(FHUM[hn]={x:0,y:0,v:null,h:null});o.x=e.x;o.y=e.y;o.h=e;o.v=null;C.hum.push(o);hn++;}
  C.mobs=G.mobs;
  for(let gi=0;gi<C.gs.length;gi++){
    const g=C.gs[gi];
    if(g.gone||g.active===false)continue;
    const ms=C.byG[g.id];if(!ms||!ms.length)continue;
    const def=FAUNA[g.sp];if(!def)continue;
    g.nearT=(g.nearT||0)-dt;
    if(g.nearT<=0){g.nearT=0.5+Math.random()*0.2;g.near=faNear(ms,C);}
    let sdt=dt;
    if(!g.near){g.lodT=(g.lodT||0)+dt;if(g.lodT<0.25)continue;sdt=g.lodT;g.lodT=0;}
    FAUNA_BEH[def.behavior](g,ms,sdt,def,C);
  }
  /* мягкое расталкивание: сортировка по x и сравнение только с соседями ближе 8 px, почти линейно вместо перебора всех пар */
  if(A.length>1){
    A.sort(faCmpX);
    for(let i=0;i<A.length;i++){
      const a=A[i];
      for(let j=i+1;j<A.length;j++){
        const b=A[j];if(b.x-a.x>=8)break;
        const d=dist(a.x,a.y,b.x,b.y);
        if(d<8&&d>0.01){const p=(8-d)*0.15,nx=(a.x-b.x)/d,ny=(a.y-b.y)/d;
          if(faOK(a.x,a.y,a.x+nx*p,a.y+ny*p)){a.x+=nx*p;a.y+=ny*p;}
          if(faOK(b.x,b.y,b.x-nx*p,b.y-ny*p)){b.x-=nx*p;b.y-=ny*p;}}
      }
    }
  }
}
/* на рассвете группы, потерявшие зверей, понемногу восстанавливаются (не на глазах у игрока) */
function faunaDawn(){
  const F=G.fauna;if(!F)return;
  F.groups.forEach(g=>{
    const def=FAUNA[g.sp];if(!def||g.active===false)return;
    const n=F.animals.filter(a=>a.gid===g.id).length;
    if(def.renew){if(def.regenChance&&Math.random()>def.regenChance)return;for(let k=n;k<g.size0&&k<n+2;k++)faAdd(g);return;}   /* возобновляемые: до двух новых за рассвет на группу (мимики не каждый рассвет) */
    if(n>0&&n<g.size0&&G.day%def.regenDays===0&&inFog(g.x,g.y))faAdd(g);
  });
}
