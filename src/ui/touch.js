/* ====================== УПРАВЛЕНИЕ ПАЛЬЦЕМ ====================== */
const ptrs=new Map();let pinch=null,fling=null,twist=0,twistOn=false;
const TWIST_MIN=.13;   /* около 7°: обычный щипок карту не вертит */
function pinchState(){const a=Array.from(ptrs.values()),r=canvas.getBoundingClientRect();return {d:Math.max(10,hyp(a[0].x-a[1].x,a[0].y-a[1].y)),a:Math.atan2(a[1].y-a[0].y,a[1].x-a[0].x),cx:(a[0].x+a[1].x)/2-r.left,cy:(a[0].y+a[1].y)/2-r.top};}
function panBy(x0,y0,x1,y1){const r=canvas.getBoundingClientRect(),a=rayGround(x0-r.left,y0-r.top,0),b=rayGround(x1-r.left,y1-r.top,0);let dx=(a[0]-b[0])*S,dy=(a[1]-b[1])*S;const m=Math.hypot(dx,dy),k=m>260?260/m:1;cam.x+=dx*k;cam.y+=dy*k;clampCam();updateCam();return [dx*k,dy*k];}
function hoverAt(x,y){const w=toWorld(x,y),c=Math.floor(w.x*U),r=Math.floor(w.y*U);G.hover=(c>=0&&c<COLS&&r>=0&&r<ROWS)?{c:c,r:r}:null;}
canvas.addEventListener('pointerdown',e=>{
  e.preventDefault();if(!running)return;camAnim=null;fling=null;
  try{canvas.setPointerCapture(e.pointerId);}catch(_){}
  const p={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:e.timeStamp,vx:0,vy:0,moved:false,used:false};ptrs.set(e.pointerId,p);
  if(ptrs.size>1){ptrs.forEach(q=>{q.moved=true;});G.hover=null;pinch=pinchState();twist=0;twistOn=false;return;}
  if(G.over||G.paused||G.trade||G.pick||G.ask||G.dark)return;
  updateCam();if(citTapStar(p.x,p.y)){p.used=true;return;}
  /* монстра бьём сразу по касанию, палец попадает в него с запасом */
  const m=pickUnit(G.mobs,p.x,p.y,34,.35,o=>!o.guard&&!o.dead&&(ADM.reveal||!inFog(o.x,o.y)));
  if(m){const d=tapDmg();sagaTap(m);if(boon('sky'))G.mobs.slice().forEach(o=>{if(o!==m&&!o.dead&&!o.guard&&dist(o.x,o.y,m.x,m.y)<34)hitMob(o,d*.5);});hitMob(m,d);if(m.dead)taskEv('tap');p.used=true;return;}
  /* зверь, который сейчас нападает: волк или крокодил */
  if(!G.mode&&G.fauna){const a=pickUnit(G.fauna.animals,p.x,p.y,32,.3,o=>o.hostile>0&&(o.sp==='wolf'||o.sp==='croc')&&!o.away&&(ADM.reveal||!inFog(o.x,o.y)));if(a){hitAnimal(a,tapDmg());AUD.play('hit');p.used=true;return;}}
  if(pickStar(p.x,p.y)){p.used=true;return;}
  if(G.mode){hoverAt(p.x,p.y);return;}
  if(pickSick(p.x,p.y)||pickMeteor(p.x,p.y)||pickOre(p.x,p.y)||pickWonder(p.x,p.y)){p.used=true;return;}
  if(G.fauna){const a=pickUnit(G.fauna.animals,p.x,p.y,30,.25,o=>(o.sp==='pumpkin'||o.sp==='mimic')&&!o.away&&(ADM.reveal||!inFog(o.x,o.y)));
    if(a&&(a.sp==='mimic'?pokeMimic({x:a.x,y:a.y-18}):pokePumpkin({x:a.x+rnd(-5,5),y:a.y-9+rnd(-5,5)})))p.used=true;}
});
canvas.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y,dt=Math.max(1,e.timeStamp-p.t);p.x=e.clientX;p.y=e.clientY;p.t=e.timeStamp;
  if(ptrs.size>=2){
    const s=pinchState();if(pinch){const r=canvas.getBoundingClientRect();panBy(pinch.cx+r.left,pinch.cy+r.top,s.cx+r.left,s.cy+r.top);zoomAt(s.cx,s.cy,cam.z*s.d/pinch.d);
      let da=wrapA(s.a-pinch.a);if(!twistOn){twist+=da;da=0;if(Math.abs(twist)>TWIST_MIN&&s.d>60){twistOn=true;}}
      if(twistOn&&!G.trade&&!G.cine)rotateAt(s.cx,s.cy,da);}
    pinch=s;return;
  }
  if(!p.moved&&hyp(p.x-p.sx,p.y-p.sy)>10){p.moved=true;if(G.mode)G.hover=null;}
  if(p.moved){const d=panBy(ox,oy,p.x,p.y),k=Math.min(1,dt/40);p.vx+=(d[0]/dt*1000-p.vx)*k;p.vy+=(d[1]/dt*1000-p.vy)*k;}
});
function endPtr(e,cancel){
  const p=ptrs.get(e.pointerId);if(!p)return;ptrs.delete(e.pointerId);const was=pinch;pinch=ptrs.size>1?pinchState():null;
  if(was&&!pinch&&twistOn){twistOn=false;if(Math.abs(cam.a)<.1&&!camAnim)northView();}   /* почти север: доворачиваем сами */
  ptrs.forEach(q=>{q.moved=true;q.vx=q.vy=0;});
  if(!cancel&&p.moved&&!was&&!ptrs.size&&e.timeStamp-p.t<70&&Math.hypot(p.vx,p.vy)>60){const v=Math.hypot(p.vx,p.vy),k=Math.min(1,1500/cam.z/v);fling={x:p.vx*k,y:p.vy*k};}
  if(cancel||p.moved||p.used)return;tap(e.clientX,e.clientY);
}
canvas.addEventListener('pointerup',e=>endPtr(e,false));canvas.addEventListener('pointercancel',e=>endPtr(e,true));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('gesturestart',e=>e.preventDefault());document.addEventListener('dblclick',e=>e.preventDefault());
function stepFling(dt){if(!fling)return;cam.x+=fling.x*dt;cam.y+=fling.y*dt;clampCam();const k=Math.exp(-dt*5);fling.x*=k;fling.y*=k;if(Math.hypot(fling.x,fling.y)<12)fling=null;}
function tap(cx,cy){
  if(!running||G.over||G.trade||G.pick||G.ask)return;updateCam();if(G.dark){darkTap(cx,cy);return;}
  if(G.mode){hoverAt(cx,cy);const h=G.hover;if(!h)return;tryBuild(h.c,h.r);return;}
  const cv=G.caravan;if(cv&&pickUnit([cv],cx,cy,46,.5,()=>true)&&tapCaravan({x:cv.x,y:cv.y}))return;
  if(!G.msel&&(pickTurtle(cx,cy)||pickRuin(cx,cy)||citTap(cx,cy)))return;
  if(G.lily&&pickUnit([G.lily],cx,cy,34,.3,()=>true)&&pickLily({x:G.lily.x,y:G.lily.y-10}))return;
  const cp=pickUnit(G.camps,cx,cy,Math.max(36,44*cam.z),.4,o=>!o.dead);if(cp&&tapCamp({x:cp.x,y:cp.y-14}))return;
  if(!G.msel&&!G.cine){
    const hw=pickUnit(G.heroes,cx,cy,24,.2,o=>o.kind==='wolf'&&!o.dead&&!o.exp);if(hw){petWolf(hw);return;}
    const w=G.fauna?pickUnit(G.fauna.animals,cx,cy,Math.max(26,24*cam.z),.2,wolfSeen):null;
    if(w){G.sel=null;G.selCamp=0;G.selWolf=w.gid;AUD.play('select');refreshUi(true);return;}
  }
  if(G.msel){const q=pickCell(cx,cy);mselTap(buildingAt(q.c,q.r));return;}
  const p=pickCell(cx,cy),c=p.c,r=p.r;if(c<0||c>=COLS||r<0||r>=ROWS){if(G.sel||G.selCamp||G.selWolf)cancelSel();return;}
  const ib=buildingAt(c,r);if(ib&&ib.iced&&ib.stun>0){breakIce(ib);return;}
  if(chop(c,r,p))return;
  if(ib&&ib.id!==G.sel)AUD.play('select');
  G.sel=ib?ib.id:null;G.selCamp=0;G.selWolf=0;refreshUi(true);
  if(ib)revealSel(ib);
}
/* карточка не должна закрывать выбранное здание: мягко сдвигаем карту */
function revealSel(b){
  const i=$('insp').getBoundingClientRect(),n=bs(b),p=project(b.c+n/2,heightAt(b.c+n/2,b.r+n/2)+.4,b.r+n/2),m=46;
  if(p.x<i.left-m||p.x>i.right+m||p.y<i.top-m)return;
  let dx=0,dy=0;if(i.width<vw*.6&&i.left>vw*.35)dx=p.x-(i.left-m-20);else dy=p.y-(i.top-m-20);
  const d=scr2map(dx/cam.z,dy/cam.z/Math.sin(PITCH));camAnim={z:cam.z,x:cam.x+d[0],y:cam.y+d[1],t:.6};
}
$('zHome').addEventListener('click',()=>{fling=null;homeView();});
/* компас: виден, пока карта повёрнута; касание возвращает север наверх */
const zNorth=$('zNorth'),needle=zNorth.firstElementChild;let compA=9;
zNorth.addEventListener('click',()=>{fling=null;northView();AUD.play('tick');});
function syncCompass(){if(Math.abs(cam.a-compA)<.002)return;compA=cam.a;zNorth.hidden=Math.abs(compA)<.02;needle.style.transform='rotate('+compA.toFixed(3)+'rad)';}
