/* ---------- эффекты ---------- */
const PART_CAP=800;   /* потолок частиц: в больших боях список не растёт без границ */
let toastTimer=0,toastQ=[],toastAt=0;
/* важное сообщение (от 4 с) не затирает другое важное, а ждёт своей очереди */
let toastFew=false;try{toastFew=localStorage.getItem('derevnya-toast')==='few';}catch(e){}
const toastSeen=new Map();
function toast(msg,kind,ms){
  ms=ms||3200;const el=$('toast'),tx=$('toastT'),now=performance.now();
  if(running&&ms>=3000){if(toastFew&&kind!=='bad'&&kind!=='warn'&&ms<6000)return;const t=toastSeen.get(msg);if(t&&now-t<25000)return;toastSeen.set(msg,now);if(toastSeen.size>40)toastSeen.clear();}   /* одно и то же дважды подряд не повторяем */
  if(!el.hidden&&ms>=4000&&toast.ms>=4000&&now-toastAt<2600&&tx.textContent!==msg){if(toastQ.length<2)toastQ.push([msg,kind,ms]);return;}
  tx.textContent=msg;el.className='toast '+(kind||'');el.hidden=false;toastAt=now;toast.ms=ms;
  clearTimeout(toastTimer);toastTimer=setTimeout(nextToast,ms);
}
function nextToast(){const q=toastQ.shift();$('toast').hidden=true;if(q){toastSeen.delete(q[0]);toast(q[0],q[1],q[2]);}}
$('toastX').addEventListener('click',e=>{e.stopPropagation();clearTimeout(toastTimer);nextToast();});
function hideToast(){clearTimeout(toastTimer);toastQ.length=0;$('toast').hidden=true;}
/* ---------- логика ---------- */
/* ---------- навигация ----------
   Высоты: с низины на возвышенность (и обратно) можно шагнуть только через клетку-пандус.
   Стены: для монстров это препятствие, которое можно пробить; для жителей и героев стены проходимы.
   Если прямая дорога свободна, юнит идёт напрямую, иначе по пути A* по клеткам. */
let navVer=0,navBuilt=-1,navArr=null,navLen=-1,navWall=null;
function navDirty(){navVer++;}
function navRebuild(){
  if(navBuilt===navVer&&navArr===G.buildings&&navLen===G.buildings.length)return;
  navBuilt=navVer;navArr=G.buildings;navLen=G.buildings.length;
  if(!navWall)navWall=new Int32Array(MAXC*MAXR);else navWall.fill(0);
  G.buildings.forEach(b=>{if(b.type==='wall')navWall[b.r*COLS+b.c]=b.id;});
}
function tcol(x){return clamp(Math.floor(x/S),0,COLS-1);}
function trow(y){return clamp(Math.floor((y-1)/S),0,ROWS-1);}
function hStep(c0,r0,c1,r1){return (hill[r0][c0]===hill[r1][c1]||ramp[r0][c0]||ramp[r1][c1])&&waterT[r1][c1]!==1;}   /* в глубокую воду не шагнуть, брод проходим */
/* шаг между соседними клетками (в том числе по диагонали): высота, углы и, для монстров, стены; goal — клетка цели, там стена не мешает */
function stepOK2(c0,r0,c1,r1,mob,goal){
  if(!hStep(c0,r0,c1,r1))return false;
  if(c0!==c1&&r0!==r1){
    if(!hStep(c0,r0,c1,r0)||!hStep(c1,r0,c1,r1)||!hStep(c0,r0,c0,r1)||!hStep(c0,r1,c1,r1))return false;
    if(mob&&(navWall[r0*COLS+c1]||navWall[r1*COLS+c0]))return false;
  }
  if(mob&&navWall[r1*COLS+c1]&&(r1*COLS+c1)!==goal)return false;
  return true;
}
function losClear(x0,y0,x1,y1,mob,goal){
  const d=hyp(x1-x0,y1-y0),n=Math.max(1,Math.ceil(d/10));
  let pc=tcol(x0),pr=trow(y0);
  for(let i=1;i<=n;i++){
    const c=tcol(x0+(x1-x0)*i/n),r=trow(y0+(y1-y0)*i/n);
    if(c===pc&&r===pr)continue;
    if(!stepOK2(pc,pr,c,r,mob,goal))return false;
    pc=c;pr=r;
  }
  return true;
}
function moveOK(x0,y0,x1,y1,mob){
  const c0=tcol(x0),r0=trow(y0),c1=tcol(x1),r1=trow(y1);
  return (c0===c1&&r0===r1)||stepOK2(c0,r0,c1,r1,mob,-1);
}
const navC=new Int32Array(MAXC*MAXR),navS=new Int32Array(MAXC*MAXR),navP=new Int32Array(MAXC*MAXR),navGc=new Float32Array(MAXC*MAXR);
let navStamp=0;
const NAV_D=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
function navPath(sc,sr,gc,gr,mob){
  navRebuild();
  const start=sr*COLS+sc,goal=gr*COLS+gc;
  if(start===goal)return [];
  navStamp++;
  const heap=[];
  const push=(id,f)=>{heap.push([f,id]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;const t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;const t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}return top;};
  const hh=(c,r)=>{const dx=Math.abs(c-gc),dy=Math.abs(r-gr);return Math.max(dx,dy)+0.4142*Math.min(dx,dy);};
  navGc[start]=0;navS[start]=navStamp;navP[start]=-1;push(start,hh(sc,sr));
  let best=start,bh=hh(sc,sr),exp=0,found=false;
  while(heap.length&&exp<3600){
    const it=pop(),id=it[1];
    if(navC[id]===navStamp)continue;
    navC[id]=navStamp;exp++;
    if(id===goal){found=true;break;}
    const c=id%COLS,r=(id/COLS)|0,h0=hh(c,r);
    if(h0<bh){bh=h0;best=id;}
    for(let k=0;k<8;k++){
      const nc=c+NAV_D[k][0],nr=r+NAV_D[k][1];
      if(nc<0||nc>=COLS||nr<0||nr>=ROWS)continue;
      const nid=nr*COLS+nc;
      if(navC[nid]===navStamp)continue;
      /* стена не запрещена, а дорога: монстр пробьёт её, но обойти выгоднее */
      const wall=mob&&navWall[nid]&&nid!==goal;
      if(!wall&&!stepOK2(c,r,nc,nr,mob,goal))continue;
      if(wall&&!hStep(c,r,nc,nr))continue;
      if(wall&&c!==nc&&r!==nr)continue;
      const cost=(k<4?1:1.4142)+(wall?12:0),ng=navGc[id]+cost;
      if(navS[nid]!==navStamp||ng<navGc[nid]){navS[nid]=navStamp;navGc[nid]=ng;navP[nid]=id;push(nid,ng+hh(nc,nr));}
    }
  }
  let end=found?goal:best;
  if(end===start)return null;
  const path=[];
  for(let id=end;id!==start&&id>=0;id=navP[id])path.push(id);
  path.reverse();
  return path;
}
