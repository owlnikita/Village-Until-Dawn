/* ---------- карта ---------- */
const decor=[],tvar=[],hill=[],taiga=[],ramp=[],rdir=[],rclear=[],waterT=[],HILL_RANGE=1.3;   /* waterT: 0 суша, 1 глубокая вода (непроходима), 2 брод */
let waterCells=[];
let hillCells=[];   /* только клетки холмов, в порядке рядов: отрисовка не перебирает всё поле */
let hasTaiga=false,mapVer=0,decorVer=0;   /* по этим номерам рендер узнаёт, что рельеф или растительность изменились */
for(let r=0;r<MAXR;r++){decor[r]=[];tvar[r]=[];hill[r]=[];taiga[r]=[];ramp[r]=[];rdir[r]=[];rclear[r]=[];waterT[r]=[];for(let c=0;c<MAXC;c++){waterT[r][c]=0;ramp[r][c]=false;rdir[r][c]=null;rclear[r][c]=false;decor[r][c]=0;tvar[r][c]=0;hill[r][c]=false;taiga[r][c]=false;}}
/* биомы новых карт: 0 нет, 1 пустыня, 2 болото. oasis: клетки рядом с водой, там пустынные фермы работают в полную силу */
const biome=[],oasis=[];for(let r=0;r<MAXR;r++){biome[r]=new Uint8Array(MAXC);oasis[r]=new Uint8Array(MAXC);}
let hasDesert=false,biomeSAT=[null,null,null,null,null,null,null];
function biomeAt(c,r){return c>=0&&c<COLS&&r>=0&&r<ROWS?biome[r][c]:0;}
function biomePx(x,y){return biomeAt(Math.floor(x/S),Math.floor(y/S));}
function mkSAT(test){const a=[new Int32Array(COLS+1)];for(let r=1;r<=ROWS;r++){a[r]=new Int32Array(COLS+1);for(let c=1;c<=COLS;c++)a[r][c]=a[r-1][c]+a[r][c-1]-a[r-1][c-1]+(test(c-1,r-1)?1:0);}return a;}
/* тайга, пустыня и болото лежат по разные стороны от деревни, между ними луг. Свой генератор: старые карты не меняются */
function genBiomes(seed,ang){
  const br=mulberry(seed^0x6b10e5),side=br()<0.5?1:-1,Z=[1,2].map((id,i)=>{const a=ang+side*(i?-1:1)*(2.09+(br()-0.5)*0.35);return {id:id,ca:Math.cos(a),sa:Math.sin(a),t:8.5+br()*2.5,p:br()*6.28,q:br()*6.28};});
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    if(taiga[r][c])continue;const dx=c-BELL.c,dy=r-BELL.r;let bs=0;
    Z.forEach(z=>{const v=dx*z.ca+dy*z.sa,q=-dx*z.sa+dy*z.ca,k=v+2.2*Math.sin(q*0.4+z.p)+1.2*Math.sin(q*1.05+z.q)-z.t;if(k>bs){bs=k;biome[r][c]=z.id;}});
    if(biome[r][c]===1)hasDesert=true;
  }
}
/* мелкие пруды: много в болоте, один-два оазиса в пустыне; по ним можно ходить и рядом с ними рыбачить */
let worldNew=false;
function genPonds(seed){
  const pr=mulberry(seed^0x90d5),cells={1:[],2:[],4:[],5:[],6:[]};
  for(let r=2;r<ROWS-2;r++)for(let c=2;c<COLS-2;c++)if(biome[r][c]&&hyp(c-BELL.c,r-BELL.r)>8.5)cells[biome[r][c]].push([c,r]);
  [[1,Math.min(2,Math.round(cells[1].length/110)),1.7],[2,Math.round(cells[2].length/26),1.35]].concat(worldNew?[[4,Math.round(cells[4].length/58),1.45],[5,Math.round(cells[5].length/60),1.3],[6,Math.round(cells[6].length/80),1.4]]:[]).forEach(k=>{
    const done=[];for(let i=0,t=0;i<k[1]&&t<200&&cells[k[0]].length;t++){
      const q=cells[k[0]][Math.floor(pr()*cells[k[0]].length)],R=k[2]*(0.75+pr()*0.5);
      if(done.some(o=>hyp(o[0]-q[0],o[1]-q[1])<(k[0]===1?9:4)))continue;
      for(let r=q[1]-3;r<=q[1]+3;r++)for(let c=q[0]-3;c<=q[0]+3;c++)if(biomeAt(c,r)===k[0]&&!waterT[r][c]&&hyp(c-q[0],(r-q[1])*1.2)<R*(0.8+0.35*pr()))waterT[r][c]=k[0]===4?1:2;   /* озёра лавы не перейти */
      done.push(q);i++;
    }
  });
}
let taigaSAT=null;
function inTaiga(c,r){return c>=0&&c<COLS&&r>=0&&r<ROWS&&taiga[r][c];}
function taigaPx(x,y){return inTaiga(Math.floor(x/S),Math.floor(y/S));}
function isHill(c,r){return c>=0&&c<COLS&&r>=0&&r<ROWS&&hill[r][c];}
const DECOR=[];
/* процедурная генерация: рощи, каменистые поля и холмы зависят от зерна (seed) */
/* на каждой возвышенности 1–3 пандуса: подняться и спуститься можно только по ним */
function genRamps(){
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){ramp[r][c]=false;rdir[r][c]=null;rclear[r][c]=false;}
  const seen=[];for(let r=0;r<ROWS;r++)seen[r]=[];
  const D4=[[0,1],[0,-1],[1,0],[-1,0]];
  for(let r0=0;r0<ROWS;r0++)for(let c0=0;c0<COLS;c0++){
    if(!hill[r0][c0]||seen[r0][c0])continue;
    const comp=[],q=[[c0,r0]];seen[r0][c0]=true;
    while(q.length){const t=q.pop();comp.push(t);D4.forEach(d=>{const nc=t[0]+d[0],nr=t[1]+d[1];if(nc>=0&&nc<COLS&&nr>=0&&nr<ROWS&&hill[nr][nc]&&!seen[nr][nc]){seen[nr][nc]=true;q.push([nc,nr]);}});}
    const cand=[];
    comp.forEach(t=>{
      let best=null,bd=1e9;
      D4.forEach(d=>{const nc=t[0]+d[0],nr=t[1]+d[1];if(nc<1||nc>=COLS-1||nr<1||nr>=ROWS-1||hill[nr][nc])return;const dd=hyp(nc-BELL.c,nr-BELL.r);if(dd<bd){bd=dd;best=d;}});
      if(best)cand.push({c:t[0],r:t[1],d:best,bd:bd});
    });
    if(!cand.length)continue;
    cand.sort((a,b)=>a.bd-b.bd||a.r-b.r||a.c-b.c);
    const k=1+(comp.length>10?1:0)+(comp.length>26?1:0),chosen=[cand[0]];
    while(chosen.length<k){
      let bc=null,bs=-1;
      cand.forEach(a=>{let md=99;chosen.forEach(b=>{md=Math.min(md,Math.abs(a.c-b.c)+Math.abs(a.r-b.r));});if(md>bs){bs=md;bc=a;}});
      if(!bc||bs<4)break;chosen.push(bc);
    }
    chosen.forEach(a=>{
      ramp[a.r][a.c]=true;rdir[a.r][a.c]=a.d;rclear[a.r][a.c]=true;
      const er=a.r+a.d[1],ec=a.c+a.d[0];rclear[er][ec]=true;decor[er][ec]=0;
    });
  }
}
/* данные о камнях (виды RK, большие камни ROCKS) нужны уже при генерации карты, поэтому объявлены до genMap */
const RK=[];
function rkAdd(fw,fh,pal,o){RK.push(Object.assign({fw:fw,fh:fh,pal:pal,seed:RK.length+3},o||{}));}
[[0],[1],[2],[3],[4],[0,{moss:1}]].forEach(a=>rkAdd(1,1,a[0],a[1]));   /* 1x1: индексы 0..5 (rockKind берёт их) */
rkAdd(2,1,0);
rkAdd(2,1,1,{rust:1});
rkAdd(2,1,4,{crack:1});
rkAdd(1,2,2);
rkAdd(1,2,3,{speck:1});
rkAdd(1,2,0,{crack:1});
rkAdd(2,2,0,{moss:1});
rkAdd(2,2,1);
rkAdd(2,2,3,{speck:1});
rkAdd(3,2,2,{crack:1});
rkAdd(3,2,0,{moss:1});
rkAdd(2,3,4);
rkAdd(2,3,1,{rust:1});
function rkIdx(fw,fh){const a=[];RK.forEach((d,i)=>{if(d.fw===fw&&d.fh===fh)a.push(i);});return a;}
let ROCKS=[],rockAt=[];
function rockOf(c,r){return (rockAt[r]&&rockAt[r][c])||null;}
function genBigRocks(seed){
  const rr=mulberry(seed^0x7a3c91d5),K=COLS*ROWS/972;
  ROCKS=[];rockAt=[];for(let r=0;r<ROWS;r++){rockAt[r]=[];for(let c=0;c<COLS;c++)rockAt[r][c]=null;}
  [[2,1,2],[1,2,2],[2,2,2],[3,2,1],[2,3,1]].forEach(pl=>{
    const fw=pl[0],fh=pl[1],n=Math.max(1,Math.round(pl[2]*K)),vars=rkIdx(fw,fh);let placed=0;
    for(let tries=0;tries<400&&placed<n;tries++){
      const c=1+Math.floor(rr()*(COLS-fw-1)),r=1+Math.floor(rr()*(ROWS-fh-1));
      if(hyp(c+fw/2-BELL.c,r+fh/2-BELL.r)<5.5)continue;
      let ok=true;
      for(let y=r-1;y<=r+fh&&ok;y++)for(let x=c-1;x<=c+fw&&ok;x++){
        if(y<0||y>=ROWS||x<0||x>=COLS){ok=false;break;}
        const inner=x>=c&&x<c+fw&&y>=r&&y<r+fh;
        if(inner){if(decor[y][x]||waterT[y][x]||hill[y][x]||ramp[y][x]||rclear[y][x])ok=false;}
        else if(decor[y][x]===2||ramp[y][x]||rclear[y][x])ok=false;   /* не слипаются с другими камнями и не закрывают пандусы */
      }
      if(!ok)continue;
      const nn=fw*fh,rk={c:c,r:r,w:fw,h:fh,vi:vars[Math.floor(rr()*vars.length)],hits:Math.round(5*Math.pow(nn,0.85)),get:3*nn};
      for(let y=r;y<r+fh;y++)for(let x=c;x<c+fw;x++){decor[y][x]=2;rockAt[y][x]=rk;}
      ROCKS.push(rk);placed++;
    }
  });
}
/* ====================== ЦВЕТЫ ======================
   Поляны цветов: только на лугу (не в тайге, не на воде, холмах и под деревьями/камнями).
   Лето: цветы появляются понемногу (у каждого свой порог), к концу лета их больше всего.
   Осень: засыхают (буреют, никнут), потом по одному исчезают; к зиме не остаётся ни одного.
   На следующий год набор «ранних» и «поздних» цветов другой. Отрисовка: отдельный холст земли, перерисовывается только при сдвиге по сезону. */
const FL_TYPES={
  daisy:{h:9,head:'star',c:'#ffffff',c2:'#f2c230'},          /* ромашка */
  poppy:{h:7,head:'cup',c:'#cc4a40',c2:'#3a2420'},           /* мак */
  cornflower:{h:9,head:'star',c:'#4a7be0',c2:'#27399a'},      /* василёк */
  buttercup:{h:7,head:'star',c:'#ffd83a',c2:'#e8a81c'},       /* лютик */
  lavender:{h:12,head:'spike',c:'#a57be0',c2:'#7c4fb8'},      /* лаванда */
  bluebell:{h:10,head:'bells',c:'#8fa8f4',c2:'#5c6ed0'},      /* колокольчик */
  clover:{h:5,head:'blob',c:'#f08ac0',c2:'#ffc4e2'},          /* розовый клевер */
  forgetmenot:{h:5,head:'star',c:'#8fd0ff',c2:'#ffe35a'},     /* незабудка */
  marigold:{h:8,head:'star',c:'#ff9a2e',c2:'#c25a10'},        /* ноготки */
  sunflower:{h:16,head:'sun',c:'#ffd21f',c2:'#6a3f12'}        /* подсолнух */
};
const FL_PATCHES=[   /* виды полян: набор цветов и «вес» (как часто встречается) */
  {t:['daisy'],w:2},{t:['poppy'],w:0.6},{t:['cornflower'],w:2},{t:['buttercup'],w:2},{t:['lavender'],w:2},{t:['bluebell'],w:1.5},{t:['clover'],w:1.5},{t:['marigold'],w:1},
  {t:['daisy','cornflower','clover','buttercup'],w:3},          /* луговое разнотравье */
  {t:['cornflower','poppy','cornflower','daisy'],w:2},                        /* маки с васильками */
  {t:['poppy','daisy','bluebell','marigold','lavender','cornflower'],w:2},    /* пёстрая поляна */
  {t:['forgetmenot','daisy'],w:1.5},                             /* незабудки с ромашками */
  {t:['sunflower','sunflower','buttercup'],w:0.7}                /* подсолнухи */
];
let FLOWERS=[];
function genFlowers(seed){
  const fr=mulberry(seed^0x2f6b9a35),K=COLS*ROWS/972;
  FLOWERS=[];
  const ok=(c,r)=>c>=0&&c<COLS&&r>=0&&r<ROWS&&!waterT[r][c]&&!hill[r][c]&&!taiga[r][c]&&!biome[r][c]&&!decor[r][c]&&!ramp[r][c]&&!rclear[r][c]&&!(Math.abs(c-BELL.c)<=2&&Math.abs(r-BELL.r)<=2);
  const put=(c,r,type)=>{FLOWERS.push({c:c,r:r,x:c*S+4+fr()*(S-8),y:r*S+10+fr()*(S-14),t:type,b:fr(),w:fr(),s:fr()});};
  let tot=0;FL_PATCHES.forEach(o=>{tot+=o.w;});
  const np=Math.round((5+Math.floor(fr()*3))*K),centers=[];
  for(let i=0,tries=0;i<np&&tries<400;tries++){
    const cc=2+fr()*(COLS-4),rr=2+fr()*(ROWS-4);
    if(!ok(Math.floor(cc),Math.floor(rr)))continue;
    if(hyp(cc-BELL.c,rr-BELL.r)<3.5)continue;
    if(centers.some(o=>hyp(o[0]-cc,o[1]-rr)<5))continue;   /* поляны не слипаются */
    centers.push([cc,rr]);i++;
    let pick=fr()*tot,pt=FL_PATCHES[0];for(let k=0;k<FL_PATCHES.length;k++){pick-=FL_PATCHES[k].w;if(pick<=0){pt=FL_PATCHES[k];break;}}
    const rad=2.2+fr()*1.8,n=Math.round(rad*rad*4.6);
    for(let j=0;j<n;j++){
      const a=fr()*6.283,d=rad*Math.pow(fr(),0.65),c=Math.floor(cc+Math.cos(a)*d),r=Math.floor(rr+Math.sin(a)*d*0.9);
      if(!ok(c,r))continue;
      put(c,r,pt.t[Math.floor(fr()*pt.t.length)]);
    }
  }
  const ids=Object.keys(FL_TYPES).filter(k=>k!=='sunflower');
  for(let j=0,n=Math.round(30*K);j<n;j++){   /* одинокие цветочки по лугу */
    const c=Math.floor(fr()*COLS),r=Math.floor(fr()*ROWS);if(ok(c,r))put(c,r,ids[Math.floor(fr()*ids.length)]);
  }
  FLOWERS.sort((a,b)=>a.y-b.y);
}
/* где мы в цикле цветения: season — 'summer'/'autumn' (иначе цветов нет), p — доля сезона 0..1, y — номер года */
function floraState(){
  if(!G||(G.season!=='summer'&&G.season!=='autumn'))return null;
  const si=seasonInfo(G.day+G.seasonShift);
  if(si.id!==G.season)return {season:G.season,p:0,y:si.year};
  const n=SEASONS[si.id].days+(SEASONS[si.id].grow||0)*si.year,df=clamp(G.t/T,0,1);
  return {season:si.id,p:clamp((n-si.left+df)/n,0,1),y:si.year};
}
/* прежняя река: сверху вниз, ширина 2–3 клетки, несколько бродов (для старых сохранений) */
function legacyRiver(rng){
  {
    const side=rng()<0.5?-1:1,x0=BELL.c+side*(8+rng()*3),pa=rng()*6.28,pb=rng()*6.28,pw=rng()*6.28;
    let pl=-1,pr=-1;const span=[];
    for(let r=0;r<ROWS;r++){
      const xc=x0+2.6*Math.sin(r*0.17+pa)+1.3*Math.sin(r*0.43+pb),w=2+(Math.sin(r*0.6+pw)>0.35?1:0);
      let L=Math.round(xc-w/2),R=L+w-1;
      if(pl>=0){if(L>pr)L=pr;if(R<pl)R=pl;}
      L=clamp(L,2,COLS-4);R=clamp(R,L,COLS-3);
      for(let c=L;c<=R;c++)waterT[r][c]=1;
      span.push([L,R]);pl=L;pr=R;
    }
    [BELL.r+Math.floor(rng()*11)-5,6+Math.floor(rng()*8),ROWS-14+Math.floor(rng()*8)].forEach(fr=>{
      for(let r=fr;r<=fr+1&&r<ROWS;r++)for(let c=span[r][0];c<=span[r][1];c++)waterT[r][c]=2;
    });
  }
}
/* Новая река: от случайного края карты к другому краю (напротив или за угол), кривая Безье + извивы, ширина плавно меняется 2–5 клеток.
   Бродов (мелководье, waterT=2) три: один у ближней к колоколу точки, остальные дальше по течению. Если за 200 попыток подходящей формы нет — прежняя река. */
function genRiver2(seed){
  const rr=mulberry(seed^0x3c6ef372),bx=BELL.c+0.5,by=BELL.r+0.5;
  const edgePt=(e,u)=>e===0?{x:u*COLS,y:0,nx:0,ny:1}:e===1?{x:COLS,y:u*ROWS,nx:-1,ny:0}:e===2?{x:u*COLS,y:ROWS,nx:0,ny:-1}:{x:0,y:u*ROWS,nx:1,ny:0};
  const wantAdj=rr()<0.38;   /* вид реки выбираем один раз на карту: напротив или за угол; если не вышло за 80 попыток — любой */
  for(let attempt=0;attempt<200;attempt++){
    const e0=Math.floor(rr()*4);let e1;
    const adjTry=attempt<80?wantAdj:rr()<0.4;
    e1=adjTry?(e0+(rr()<0.5?1:3))%4:(e0+2)%4;
    const A=edgePt(e0,0.2+rr()*0.6),B=edgePt(e1,0.2+rr()*0.6),L=hyp(B.x-A.x,B.y-A.y);
    if(L<18)continue;
    const adj=(e0+e1)%2===1,kb=adj?0.22:0.3,kr=adj?0.25:0.3;   /* за угол: кривая прижимается к углу, а не бьёт в центр */
    const k1=L*(kb+rr()*kr),k2=L*(kb+rr()*kr),j1=(rr()-0.5)*L*0.5,j2=(rr()-0.5)*L*0.5;
    const P0={x:A.x-A.nx*4,y:A.y-A.ny*4},P3={x:B.x-B.nx*4,y:B.y-B.ny*4};   /* концы за краем карты, чтобы река уходила за него */
    const C1={x:A.x+A.nx*k1-A.ny*j1,y:A.y+A.ny*k1+A.nx*j1},C2={x:B.x+B.nx*k2-B.ny*j2,y:B.y+B.ny*k2+B.nx*j2};
    const N=420,pts=[];
    const ph1=rr()*6.28,ph2=rr()*6.28,f1=6.283/(15+rr()*13),f2=6.283/(6+rr()*5),amp=2.4+rr()*2.6,pw=rr()*6.28,pw2=rr()*6.28,pw3=rr()*6.28;
    let s=0,px=0,py=0;
    for(let i=0;i<=N;i++){
      const t=i/N,u=1-t,x=u*u*u*P0.x+3*u*u*t*C1.x+3*u*t*t*C2.x+t*t*t*P3.x,y=u*u*u*P0.y+3*u*u*t*C1.y+3*u*t*t*C2.y+t*t*t*P3.y;
      const dx=3*u*u*(C1.x-P0.x)+6*u*t*(C2.x-C1.x)+3*t*t*(P3.x-C2.x),dy=3*u*u*(C1.y-P0.y)+6*u*t*(C2.y-C1.y)+3*t*t*(P3.y-C2.y),dl=hyp(dx,dy)||1;
      if(i>0)s+=hyp(x-px,y-py);px=x;py=y;
      const off=amp*Math.pow(Math.sin(Math.PI*t),0.7)*(Math.sin(ph1+s*f1)+0.45*Math.sin(ph2+s*f2));   /* извивы, к концам затухают */
      pts.push({x:x-dy/dl*off,y:y+dx/dl*off,s:s,w:0});
    }
    pts.forEach(q=>{q.w=2+2.1*(0.5+0.25*Math.sin(q.s*0.23+pw)+0.25*Math.sin(q.s*0.61+pw2))+(Math.sin(q.s*0.11+pw3)>0.88?1:0);});   /* ширина 2–5 клеток, местами заводи */
    let ok=true,minClr=1e9;
    for(let i=0;i<pts.length;i++){
      const q=pts[i],inside=q.x>=0&&q.x<=COLS&&q.y>=0&&q.y<=ROWS,t=i/N;
      if(inside&&t>0.2&&t<0.8&&(q.x<2.6||q.x>COLS-2.6||q.y<2.6||q.y>ROWS-2.6)){ok=false;break;}   /* не жмётся к краю карты и не отрезает тонкую полоску суши */
      minClr=Math.min(minClr,hyp(q.x-bx,q.y-by)-q.w/2);
    }
    if(!ok||minClr<6.2||minClr>(adj?17:13.5))continue;   /* не вплотную к колоколу и не слишком далеко от него */
    const best=[];for(let r=0;r<ROWS;r++){best[r]=[];for(let c=0;c<COLS;c++)best[r][c]=-1;}
    const bd=[];for(let r=0;r<ROWS;r++){bd[r]=[];for(let c=0;c<COLS;c++)bd[r][c]=1e9;}
    let cnt=0;
    pts.forEach((q,i)=>{
      const rad=q.w/2;
      for(let r=Math.max(0,Math.floor(q.y-rad)),r1=Math.min(ROWS-1,Math.ceil(q.y+rad));r<=r1;r++)
        for(let c=Math.max(0,Math.floor(q.x-rad)),c1=Math.min(COLS-1,Math.ceil(q.x+rad));c<=c1;c++){
          const d=hyp(c+0.5-q.x,r+0.5-q.y);if(d>rad)continue;
          if(!waterT[r][c]){waterT[r][c]=1;cnt++;}
          if(d<bd[r][c]){bd[r][c]=d;best[r][c]=i;}
        }
    });
    if(cnt<110){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)waterT[r][c]=0;continue;}
    /* броды: ближайшая к колоколу точка + ещё два, друг от друга и от концов не ближе 14 клеток вдоль течения */
    const ins=[];pts.forEach((q,i)=>{if(q.x>=1&&q.x<=COLS-1&&q.y>=1&&q.y<=ROWS-1)ins.push(i);});
    if(ins.length<20){for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)waterT[r][c]=0;continue;}
    let near=ins[0];ins.forEach(i=>{if(hyp(pts[i].x-bx,pts[i].y-by)<hyp(pts[near].x-bx,pts[near].y-by))near=i;});
    const fords=[pts[near].s],sMin=pts[ins[0]].s+5,sMax=pts[ins[ins.length-1]].s-5;
    for(let tries=0;tries<40&&fords.length<3;tries++){
      const sf=sMin+rr()*(sMax-sMin);
      if(fords.every(f=>Math.abs(f-sf)>=14))fords.push(sf);
    }
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
      if(waterT[r][c]!==1||best[r][c]<0)continue;
      const sc=pts[best[r][c]].s;
      if(fords.some(f=>Math.abs(sc-f)<=1.2))waterT[r][c]=2;
    }
    return true;
  }
  return false;
}
function genMap(seed,rv){
  rv=rv||2;mapSize(rv);navDirty();worldNew=rv>=4;BELL.c=20;BELL.r=26;
  const rng=mulberry(seed),hr=mulberry(seed^0x5bd1e995),gv=[],rk=[],K=COLS*ROWS/972;
  /* тайга: полоса вдоль случайной стороны с волнистой границей, подальше от колокола */
  const ang=rng()*Math.PI*2,ca=Math.cos(ang),sa=Math.sin(ang),ph1=rng()*6.28,ph2=rng()*6.28,thr=10+rng()*3;
  hasTaiga=false;
  if(worldNew)worldPlace(seed,rv);
  else for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    const dx=c-BELL.c,dy=r-BELL.r,pr=dx*ca+dy*sa,q=-dx*sa+dy*ca;
    const t=pr+2.6*Math.sin(q*0.45+ph1)+1.4*Math.sin(q*1.1+ph2)>thr;
    taiga[r][c]=t;if(t)hasTaiga=true;
  }
  /* река: у новых карт (rv=2) течёт от одного края к другому по извилистой кривой переменной ширины; старые сохранения (rv=1) — прежняя вертикальная */
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)waterT[r][c]=0;
  if(!(rv>=2&&genRiver2(seed)))legacyRiver(rng);
  if(!worldNew)hasDesert=false;for(let r=0;r<ROWS;r++){if(!worldNew)biome[r].fill(0);oasis[r].fill(0);}
  if(rv>=3){if(!worldNew)genBiomes(seed,ang);genPonds(seed);   /* rv=3: карты с пустыней и болотом */
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(biome[r][c]===1)for(let y=Math.max(0,r-2);y<=Math.min(ROWS-1,r+2);y++)for(let x=Math.max(0,c-2);x<=Math.min(COLS-1,c+2);x++)if(waterT[y][x])oasis[r][c]=1;}
  waterCells=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(waterT[r][c])waterCells.push([c,r]);
  const nearW=(c,r)=>{for(let y=r-2;y<=r+2;y++)for(let x=c-2;x<=c+2;x++)if(y>=0&&y<ROWS&&x>=0&&x<COLS&&waterT[y][x])return true;return false;};
  for(let i=0,n=Math.round((4+Math.floor(rng()*4))*K);i<n;i++)gv.push({c:rng()*COLS,r:rng()*ROWS,rad:3+rng()*3.5});
  for(let i=0,n=Math.round((2+Math.floor(rng()*3))*K);i<n;i++)rk.push({c:rng()*COLS,r:rng()*ROWS,rad:2+rng()*2});
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
    hill[r][c]=false;tvar[r][c]=rng();
    const near=Math.abs(c-BELL.c)<=2&&Math.abs(r-BELL.r)<=2,v=rng();
    let td=0.03,rd=0.02;
    gv.forEach(o=>{const d=hyp(c-o.c,r-o.r);if(d<o.rad)td+=0.5*(1-d/o.rad);});
    rk.forEach(o=>{const d=hyp(c-o.c,r-o.r);if(d<o.rad)rd+=0.3*(1-d/o.rad);});
    if(taiga[r][c]){td=0.2+0.1*Math.sin(c*0.7+r*0.5);rd*=0.6;}   /* густой ельник */
    const bm=biome[r][c];let tk=taiga[r][c]?3:1;
    if(bm===1){const oa=oasis[r][c];td=oa?0.3:0.055;rd=0.03+rd*0.9;tk=oa?5:4;}   /* пальмы у воды, кактусы и камни на песке */
    else if(bm===2){td=0.15+0.1*Math.sin(c*0.8+r*0.55);rd*=0.25;tk=6;}
    else if(bm===4){td=0.075;rd=0.05+rd;tk=7;}   /* обугленные стволы и глыбы */
    else if(bm===5){td=0.17+0.08*Math.sin(c*0.7-r*0.6);rd*=0.4;tk=8;}   /* гигантские грибы */
    else if(bm===6){td=0.10;rd=0.03+rd*0.7;tk=9;}   /* друзы кристаллов */
    decor[r][c]=(near||waterT[r][c])?0:(v<td?tk:(v<td+rd?2:0));
  }
  const want=Math.round((4+Math.floor(hr()*5))*K);let n=0,tries=0;
  while(n<want&&tries<800){
    tries++;
    const cc=2+Math.floor(hr()*(COLS-4)),rr=2+Math.floor(hr()*(ROWS-4)),rad=1.6+hr()*1.5;
    const d=hyp(cc-BELL.c,rr-BELL.r);
    if(d<4.5||d>(rv>4?44:22))continue;   /* холмы бывают и в тайге (зимой) */
    for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(hyp(c-cc,(r-rr)*1.15)<rad*(0.85+0.3*hr())&&!nearW(c,r)){hill[r][c]=true;decor[r][c]=0;}
    n++;
  }
  genRamps();
  hillCells=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(hill[r][c])hillCells.push([c,r]);
  genBigRocks(seed);if(worldNew)genGiants(seed);
  computeForest();
  DECOR.length=0;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)if(decor[r][c]){const rp=rockAt[r][c];if(rp&&(rp.c!==c||rp.r!==r))continue;const ob={c:c,r:r,d:decor[r][c],v:tvar[r][c],rock:rp,h:rp?rp.h:1};DECOR.push(ob);if(rp)rp.o=ob;}
  genFlowers(seed);
  taigaSAT=mkSAT((c,r)=>taiga[r][c]);{const has={};for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)has[biome[r][c]]=1;biomeSAT=[0,1,2,3,4,5,6].map(k=>k&&(has[k]||k<3&&rv<4)?mkSAT((c,r)=>biome[r][c]===k):null);}worldScan();
  mapVer++;decorVer++;
}
function visR(b){return (1+0.2*upLv('sight'))*((b.type==='bell'?210+12*(b.lvl-1):(b.type==='lookout'?262:b.type==='lantern'?215:(b.type==='tower'?175:(b.type==='wall'||b.type==='trap'?70:b.type==='ballista'?165:130))))+(isHill(b.c,b.r)?45:0)+(b.type==='tower'?(b.lvl-1)*15:0));}
/* туман: сетка видимости 4 px, пересобирается только при смене построек/уровней/зрения; запрос inFog теперь O(1), а не перебор всех построек */
const FOGC=4,FGW=Math.ceil(MAXC*S/FOGC),FGH=Math.ceil(MAXR*S/FOGC),fogGrid=new Uint8Array(FGW*FGH);
let fogGSig='';
function fogSigNow(){return G.seed+':'+G.buildings.length+':'+G.buildings.reduce((a,b)=>a+b.id*7+b.lvl,0)+':'+upLv('sight');}
function fogGridSync(){
  const sig=fogSigNow();if(sig===fogGSig)return;
  fogGSig=sig;fogGrid.fill(0);
  for(let i=0;i<G.buildings.length;i++){
    const b=G.buildings[i],R=visR(b)*0.92,cx=ex(b),cy=bcy(b),R2=R*R;
    const gx0=Math.max(0,Math.floor((cx-R)/FOGC)),gx1=Math.min(FGW-1,Math.ceil((cx+R)/FOGC)),gy0=Math.max(0,Math.floor((cy-R)/FOGC)),gy1=Math.min(FGH-1,Math.ceil((cy+R)/FOGC));
    for(let gy=gy0;gy<=gy1;gy++){const dy=(gy+0.5)*FOGC-cy,row=gy*FGW;for(let gx=gx0;gx<=gx1;gx++){const dx=(gx+0.5)*FOGC-cx;if(dx*dx+dy*dy<R2)fogGrid[row+gx]=1;}}
  }
}
function inFogSlow(x,y){
  for(let i=0;i<G.buildings.length;i++){const b=G.buildings[i],R=visR(b)*0.92,dx=x-ex(b),dy=y-(bcy(b));if(dx*dx+dy*dy<R*R)return false;}
  return true;
}
/* бойцы отряда (монстры логова, демоны-жители, герои в походе) рассеивают туман вокруг себя: круг идёт за ними.
   FOGDYN хранит x, y, радиус подряд и обновляется каждый шаг логики; тот же список использует и отрисовка тумана. */
const FOGDYN=[];
function fogDynSync(){
  FOGDYN.length=0;
  const Lg=G.legion,V=G.villagers,Hh=G.heroes;
  for(let i=0;i<Lg.length;i++){const u=Lg[i];if(!u.dead&&(u.state==='raid'||u.state==='ret'))FOGDYN.push(u.x,u.y,120);}
  for(let i=0;i<V.length;i++){const v=V[i];if(v.state==='raid'||v.state==='ret')FOGDYN.push(v.x,v.y,100);}
  for(let i=0;i<Hh.length;i++){const hh=Hh[i];if(hh.exp&&!hh.dead)FOGDYN.push(hh.x,hh.y,110);}
}
function inFog(x,y){
  if(G.dark)return false;
  if(x<0||y<0||x>=W||y>=H){if(!inFogSlow(x,y))return false;}
  else if(fogGrid[((y/FOGC)|0)*FGW+((x/FOGC)|0)]!==0)return false;
  for(let i=0;i<FOGDYN.length;i+=3){const dx=x-FOGDYN[i],dy=y-FOGDYN[i+1],R=FOGDYN[i+2]*0.92;if(dx*dx+dy*dy<R*R)return false;}
  return true;
}
/* строить можно только на открытом месте: ни один центр клетки не должен быть в тумане */
function fogCells(c,r,n){
  if(ADM.reveal)return false;fogGridSync();
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(inFog((c+i+.5)*S,(r+j+.5)*S))return true;
  return false;
}
/* ---------- стены: вид зависит от соседей (маска N=1, E=2, S=4, W=8) ---------- */
let wallSet=new Set(),linkSet=new Set();   /* wallSet: только стены; linkSet: стены и башни (стены стыкуются с башнями) */
function wallMask(b,st){
  st=st||linkSet;
  const h=isHill(b.c,b.r),w=(c,r)=>st.has(c+','+r)&&isHill(c,r)===h;   /* стены и башни на разной высоте не стыкуются */
  return (w(b.c,b.r-1)?1:0)|(w(b.c+1,b.r)?2:0)|(w(b.c,b.r+1)?4:0)|(w(b.c-1,b.r)?8:0);
}
