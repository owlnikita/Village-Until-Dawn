/* ---------- воздух и свет новых земель: угли над лавой, споры, хрустальный блеск ---------- */
const BIOL=[.95,.30,.08],SHRL=[.30,.95,.80],CRYL=[.72,.58,1];
function drawBiomes(){
  if(!(biomeSAT[4]||biomeSAT[5]||biomeSAT[6]))return;const na=clamp(nightAlpha(G.t)*1.6,0,1),n=Math.min(5,Math.ceil(FDT*170));
  for(let i=0;i<n;i++){const x=rnd(CV.x0,CV.x1),z=rnd(CV.z0,CV.z1),c=Math.floor(x),r=Math.floor(z);if(c<0||r<0||c>=COLS||r>=ROWS)continue;const b=biome[r][c];if(b<4)continue;const y=Math.max(WATER_Y,heightAt(x,z));
    if(b===4){const lava=waterT[r][c]>0;if(lava||Math.random()<.30)part(x,y+.05,z,rnd(-.15,.15),rnd(.35,1.1),rnd(-.1,.1),rnd(1.2,2.6),rnd(.03,.07),[1,rnd(.35,.6),.12],.95,-.05,true,.2);else if(Math.random()<.5)part(x,y+rnd(1,3),z,rnd(.05,.3),-.18,0,3.2,.05,[.42,.38,.38],.55,0,false);}
    else if(b===5)part(x,y+rnd(.1,1.2),z,rnd(-.12,.12),rnd(.03,.16),rnd(-.1,.1),rnd(2.5,4.5),rnd(.04,.09),Math.random()<.7?[.40,1,.86]:[.86,.55,1],.45+.45*na,-.01,true);
    else part(x,y+rnd(.1,.8),z,0,rnd(.02,.10),0,rnd(.5,1.1),rnd(.05,.12),Math.random()<.5?[.86,.80,1]:[.75,.95,1],.95,0,true);}
  /* свет: лава горит всегда, грибы и кристаллы разгораются к ночи */
  let k=0;const c0=Math.max(0,Math.floor(CV.x0)-1),c1=Math.min(COLS-1,Math.ceil(CV.x1)+1),r0=Math.max(0,Math.floor(CV.z0)-1),r1=Math.min(ROWS-1,Math.ceil(CV.z1)+1);
  for(let r=r0;r<=r1&&k<46;r++)for(let c=c0;c<=c1&&k<46;c++){const b=biome[r][c];if(b<4)continue;const h=(c*7+r*13)%4;
    if(b===4&&waterT[r][c]&&h<2){light(c+.5,r+.5,2.3,BIOL,.42+.40*na+.06*Math.sin(NOW*2+c));k++;}
    else if(na>.05&&b===5&&decor[r][c]===8&&h<3){light(c+.5,r+.5,2.1,h?SHRL:[.75,.40,1],.62*na);k++;}
    else if(na>.05&&b===6&&decor[r][c]===9){light(c+.5,r+.5,1.8,CRYL,.55*na);k++;}}
}
/* кристаллы-исполины и те, кто в них застыл */
const GTINT=[[.74,.62,1],[.62,.80,1],[1,.70,.90]];
function drawGiants(){
  if(!biomeSAT[6])return;const na=clamp(nightAlpha(G.t)*1.6,0,1);
  ROCKS.forEach(k=>{if(!k.gem)return;const x=k.c+1.5,z=k.r+1.5;if(!onView(x,z,6))return;
    const y=heightAt(x,z),t=GTINT[k.tn],sh=(G.hitFx[k.r*COLS+k.c]||0)>performance.now()?.03*Math.sin(NOW*90):0,f=ANCIENT[k.fig];
    put(MODELS.gbase,x,y-.03,z,k.ry,k.s*.98,STEEL,po({sw:-2}));put(MODELS[k.fig%2?'giant2':'giant1'],x+sh,y,z,k.ry,k.s,t,po({sw:-2}));
    /* фигура стоит лицом к камере, чуть над землёй, словно её подхватило и не отпустило */
    const c=CLIPS[f.a]||CLIPS['hum.idle'],i=c[0]+Math.min(c[1]-1,Math.floor(c[1]*f.k));po({fa:i,fb:i,sw:-2,ov:.24,gl:1.55+.10*Math.sin(NOW*1.1+k.c)});put(MODELS[f.m],x,y+.75,z+.12,f.r,f.s*1.55,[1,.86,.62],PO);
    light(x,z+.9,2.3*k.s,mix3(CRYL,t,.5),.18+.75*na);
    if(Math.random()<FDT*2.2)part(x+rnd(-1.3,1.3),y+rnd(.4,3.8*k.s),z+rnd(-.9,1.3),0,.05,0,rnd(.6,1.2),rnd(.06,.14),[.92,.86,1],.95,0,true);
    if(!k.told&&cam.z>.6&&!inFog(k.c*S+60,k.r*S+60)){k.seen=1;LABELQ.push([x,y+.4,z+1.9,'Кто внутри?',[.90,.84,1],14,.7+.25*Math.sin(NOW*2.4)]);}});
}
