/* ---------- рубка деревьев и камней (улучшение «Топор и кирка») ---------- */
const CHOP={7:{hits:3,res:'wood',get:3,col:'#3a3230',snd:'chop'},8:{hits:4,res:'wood',get:4,col:'#cdbfe0',snd:'chop'},9:{hits:5,res:'stone',get:4,col:'#c9b4ff',snd:'mine'},1:{hits:3,res:'wood',get:3,col:'#8a6238',snd:'chop'},3:{hits:4,res:'wood',get:4,col:'#5a4028',snd:'chop'},2:{hits:5,res:'stone',get:3,col:'#a9afb6',snd:'mine'},
  4:{hits:2,res:'food',get:3,col:'#5fae5a',snd:'chop'},5:{hits:3,res:'wood',get:3,col:'#a87b4e',snd:'chop'},6:{hits:4,res:'wood',get:5,col:'#5d5546',snd:'chop'}};   /* кактус, пальма, болотное дерево */
function cutDecor(c,r,silent){
  const rk=rockOf(c,r);decorVer++;
  if(rk){for(let y=rk.r;y<rk.r+rk.h;y++)for(let x=rk.c;x<rk.c+rk.w;x++){decor[y][x]=0;rockAt[y][x]=null;}
    const ri=ROCKS.indexOf(rk);if(ri>=0)ROCKS.splice(ri,1);const di=DECOR.findIndex(o=>o.rock===rk);if(di>=0)DECOR.splice(di,1);
    if(!silent){const k=rk.r*COLS+rk.c;if(G.env.cut.indexOf(k)<0)G.env.cut.push(k);}return;}
  decor[r][c]=0;
  const i=DECOR.findIndex(o=>o.c===c&&o.r===r);if(i>=0)DECOR.splice(i,1);
  if(!silent){const k=r*COLS+c;if(G.env.cut.indexOf(k)<0)G.env.cut.push(k);}
}
/* true, если касание обработано (удар, подсказка или туман); false, если тут нечего рубить */
function chop(c,r,p){
  if(buildingAt(c,r))return false;
  let tc=c,tr=r;
  if(!decor[r][c]){   /* крона дерева торчит над клеткой: касание верхушки бьёт дерево ниже */
    const d2=r+1<ROWS?decor[r+1][c]:0;
    if(d2&&d2!==2&&p.y>(r+1)*S-14&&!buildingAt(c,r+1))tr=r+1;else return false;
  }
  const d=decor[tr][tc];let df=CHOP[d];if(!df)return false;
  const rk=d===2?rockOf(tc,tr):null;if(rk){tc=rk.c;tr=rk.r;df=Object.assign({},df,{hits:rk.hits,get:rk.get});}   /* большой камень добывается целиком */
  if(rk&&rk.gem&&(!rk.told||upLv('tools')<1)&&(ADM.reveal||!inFog(rk.c*S+S*1.5,rk.r*S+S*1.5))){gemTell(rk);return true;}
  if(upLv('tools')<1){
    if(!G.seen.tools){G.seen.tools=true;toast('Деревья и камни можно рубить после улучшения «Топор и кирка» в Академии.','warn',3400);}
    return true;
  }
  const wx=tc*S+(rk?rk.w:1)*S/2,wy=tr*S+(rk?rk.h:1)*S/2;
  if(!ADM.reveal&&inFog(wx,wy)){toast('Это место скрыто туманом','warn',1400);return true;}
  const key=tr*COLS+tc,hp=G.env.hp,left=(hp[key]===undefined?df.hits:hp[key])-1,now=performance.now();
  G.hitFx[key]=now+160;
  for(const k in G.hitFx)if(G.hitFx[k]<now-2000)delete G.hitFx[k];
  dust(wx,wy+6,df.col,5);
  if(left>0){hp[key]=left;AUD.play(df.snd);return true;}
  delete hp[key];
  G.res[df.res]+=df.get;
  popText(wx,wy-18,'+'+df.get+' '+({wood:'дерева',stone:'камня',food:'еды'})[df.res],({wood:'#d9b27a',stone:'#cfd6de',food:'#9be04a'})[df.res]);
  dust(wx,wy,df.col,12);
  cutDecor(tc,tr);if(rk&&rk.gem)gemBreak(rk,wx,wy);AUD.play('felled');taskEv('chop');refreshUi(true);
  return true;
}
/* ---------- синяя паучья лилия ----------
   После 2 недель при рассвете один раз бросается 30%: лилия появляется в тумане. Касание подбирает её (топор не нужен). */
function lilyVisible(l){return (ADM.reveal||!inFog(l.x,l.y))&&!buildingAt(l.c,l.r);}
function spawnLily(mode){
  const bx=BELL.c*S+S/2,by=BELL.r*S+S/2;
  let best=null;
  for(let i=0;i<500&&!best;i++){
    const c=2+Math.floor(Math.random()*(COLS-4)),r=2+Math.floor(Math.random()*(ROWS-4));
    if(!isFree(c,r))continue;
    const x=c*S+S/2,y=r*S+S/2,d=Math.hypot(x-bx,y-by),fog=inFog(x,y);
    if(mode==='near'){if(d>S*2&&d<S*6&&!fog)best={c:c,r:r,x:x,y:y};}
    else if(fog&&d>320&&d<860)best={c:c,r:r,x:x,y:y};
  }
  for(let i=0;i<500&&!best&&mode!=='near';i++){   /* запасной вариант: любая свободная клетка вне видимости */
    const c=1+Math.floor(Math.random()*(COLS-2)),r=1+Math.floor(Math.random()*(ROWS-2));
    if(isFree(c,r)&&inFog(c*S+S/2,r*S+S/2))best={c:c,r:r,x:c*S+S/2,y:r*S+S/2};
  }
  if(best)G.lily=best;
  return !!best;
}
function pickLily(p){
  const l=G.lily;if(!l||!lilyVisible(l))return false;
  if(Math.hypot(p.x-l.x,p.y-(l.y-10))>30)return false;
  G.lily=null;G.lilyFound=true;G.res.lily=(G.res.lily||0)+1;
  popText(l.x,l.y-30,'+1 паучья лилия','#9fd4ff');dust(l.x,l.y-10,'#7db7ff',16);
  AUD.play('upgrade');
  toast('Вы нашли синюю паучью лилию. В Академии открылся выбор: сварить «Снадобье вечной жизни» (путь тьмы) или сжечь лилию (путь света).','good',7000);
  refreshUi(true);
  return true;
}
