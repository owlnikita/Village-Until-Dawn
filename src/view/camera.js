/* ====================== КАМЕРА ======================
   cam.x, cam.y, cam.z остаются в старых единицах (верхний левый угол плоского вида и пикселей на пиксель карты): на них опирается логика
   грозы, каравана и заставок. 3D-камера смотрит в центр этого прямоугольника под углом.
   cam.a — поворот вокруг вертикальной оси (радианы); 0 — север вверху. В сохранение не пишется. */
const PITCH=.92,FOV=.46;
const CV={eye:[0,0,0],tx:0,tz:0,ty:0,D:10,vp:new Float32Array(16),inv:null,right:[1,0,0],up:[0,1,0],fwd:[0,0,-1],as:1,x0:0,x1:0,z0:0,z1:0,shake:0,pl:[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]};
function updateCam(){
  CV.tx=(cam.x+vw/2/cam.z)*U;CV.tz=(cam.y+vh/2/cam.z)*U;
  const gy=.25;CV.ty=gy;
  CV.D=vh/2/Math.tan(FOV/2)/(cam.z*S);CV.as=vw/vh;
  /* ближе к земле камера чуть опускается: видно лица и стены */
  const zk=clamp((cam.z-.9)/1.6,0,1),pt=PITCH-.13*zk;CV.pt=pt;
  let sx=0,sy=0;if(CV.shake>.001){const t=performance.now()*.04;sx=Math.sin(t*1.3)*CV.shake*.12;sy=Math.cos(t*1.7)*CV.shake*.1;}
  const cd=Math.cos(pt)*CV.D,e=[CV.tx+sx+Math.sin(cam.a)*cd,CV.ty+Math.sin(pt)*CV.D+sy,CV.tz+Math.cos(cam.a)*cd],t=[CV.tx+sx,CV.ty+sy,CV.tz];
  CV.eye=e;const V=m4look(e,t,[0,1,0]),Pm=m4persp(FOV,CV.as,Math.max(.5,CV.D*.35),CV.D*2.6+30);m4mul(Pm,V,CV.vp);
  CV.right=[V[0],V[4],V[8]];CV.up=[V[1],V[5],V[9]];CV.fwd=[-V[2],-V[6],-V[10]];
  /* след кадра на земле */
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  [[0,0],[vw,0],[0,vh],[vw,vh]].forEach(q=>{const g=rayGround(q[0],q[1],0);x0=Math.min(x0,g[0]);x1=Math.max(x1,g[0]);z0=Math.min(z0,g[1]);z1=Math.max(z1,g[1]);});
  CV.x0=x0;CV.x1=x1;CV.z0=z0;CV.z1=z1;
  /* боковые плоскости кадра: отсекают лишнее, когда карта повёрнута и прямоугольник выше слишком велик */
  const m=CV.vp;for(let i=0;i<4;i++){const k=i>>1,s=i&1?-1:1,p=CV.pl[i],a=m[3]+s*m[k],b=m[7]+s*m[k+4],c=m[11]+s*m[k+8],l=Math.hypot(a,b,c)||1;p[0]=a/l;p[1]=b/l;p[2]=c/l;p[3]=(m[15]+s*m[k+12])/l;}
}
function inFrame(x,y,z,r){for(let i=0;i<4;i++){const p=CV.pl[i];if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;}return true;}
/* сдвиг по экрану (вправо, вниз) -> сдвиг по карте при текущем повороте */
function scr2map(dx,dy,a){if(a===undefined)a=cam.a;const c=Math.cos(a),s=Math.sin(a);return [dx*c+dy*s,dy*c-dx*s];}
const wrapA=a=>a-Math.round(a/6.2831853)*6.2831853;
function rayDir(sx,sy){const t=Math.tan(FOV/2),a=(sx/vw*2-1)*t*CV.as,b=(1-sy/vh*2)*t,f=CV.fwd,r=CV.right,u=CV.up;return v3norm([f[0]+r[0]*a+u[0]*b,f[1]+r[1]*a+u[1]*b,f[2]+r[2]*a+u[2]*b]);}
function rayGround(sx,sy,h){const d=rayDir(sx,sy),e=CV.eye,k=d[1]<-.02?(h-e[1])/d[1]:200;return [e[0]+d[0]*k,e[2]+d[2]*k];}
/* луч до рельефа: шагаем вниз, пока не окажемся под землёй */
function rayTerrain(sx,sy){
  const d=rayDir(sx,sy),e=CV.eye;let k=(HILL_H+.2-e[1])/d[1];
  for(let i=0;i<40;i++){const x=e[0]+d[0]*k,z=e[2]+d[2]*k,y=e[1]+d[1]*k;if(y<=Math.max(WATER_Y,heightAt(x,z)))return [x,z];k+=.05/-d[1];}
  return rayGround(sx,sy,0);
}
/* экран -> карта (пиксели логики) */
function toWorld(cx,cy){const r=canvas.getBoundingClientRect(),g=rayTerrain(cx-r.left,cy-r.top);return {x:g[0]*S,y:g[1]*S};}
function project(x,y,z){const m=CV.vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];return {x:((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*vw,y:(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*vh,w:w};}
function rayBox(sx,sy,x0,y0,z0,x1,y1,z1){
  const d=rayDir(sx,sy),e=CV.eye;let a=0,b=1e9;const lo=[x0,y0,z0],hi=[x1,y1,z1];
  for(let k=0;k<3;k++){const p=(lo[k]-e[k])/d[k],q=(hi[k]-e[k])/d[k];a=Math.max(a,Math.min(p,q));b=Math.min(b,Math.max(p,q));}
  return a<=b?a:-1;
}
const pickH=b=>b.type==='bell'?[0,1.5,1.9,2.3,2.4,2.9][b.lvl]||1.5:PICK_H[b.type],PICK_H={bell:1.5,house:1.1,wood:1,stone:.7,farm:.35,market:.7,tower:1.6,barracks:1.1,academy:2.2,wall:.6,statue:1.1,lookout:2,hearth:.6,fisher:1,den:.8,ballista:.85,frost:1.3,totem:1.2,forge:1,lantern:1.1,obelisk:1.3,rare:.9,trap:.2,roost:1.7,kennel:.75};
/* касание: сначала то, что видно под пальцем (здания, деревья), затем земля */
function pickCell(cx,cy){
  const r=canvas.getBoundingClientRect(),sx=cx-r.left,sy=cy-r.top,g=rayTerrain(sx,sy);let best=1e9,res=null;
  G.buildings.forEach(b=>{const n=bs(b),y=heightAt(b.c+n/2,b.r+n/2),m=.06,t=rayBox(sx,sy,b.c+m,y,b.r+m,b.c+n-m,y+pickH(b),b.r+n-m);if(t>=0&&t<best){best=t;res={c:b.c,r:b.r,x:ex(b),y:bcy(b)};}});
  const c0=Math.floor(g[0]),r0=Math.floor(g[1]);
  for(let y=r0-2;y<=r0+2;y++)for(let x=c0-2;x<=c0+2;x++){
    if(x<0||y<0||x>=COLS||y>=ROWS)continue;const d=decor[y][x];if(!d)continue;
    const h=heightAt(x+.5,y+.5),t=d===2?rayBox(sx,sy,x+.1,h,y+.1,x+.9,h+(rockOf(x,y)?.6:.25),y+.9):rayBox(sx,sy,x+.2,h,y+.25,x+.8,h+1.15,y+.85);
    if(t>=0&&t<best){best=t;res={c:x,r:y,x:(x+.5)*S,y:(y+.5)*S};}
  }
  if(!res)res={c:c0,r:r0,x:g[0]*S,y:g[1]*S};
  return res;
}
/* ближайшее к пальцу существо по экрану; r — радиус касания в css-пикселях */
function pickUnit(list,cx,cy,rad,hh,ok){
  const q=canvas.getBoundingClientRect(),sx=cx-q.left,sy=cy-q.top;let best=null,bd=rad*rad;
  list.forEach(o=>{if(!ok(o))return;const p=project(o.x*U,groundPx(o.x,o.y)+hh+flyH(o),o.y*U),d=(p.x-sx)*(p.x-sx)+(p.y-sy)*(p.y-sy);if(d<bd){bd=d;best=o;}});
  return best;
}
/* центр кадра может дойти до края карты и выйти за него: там буфер из тумана, поэтому крайние клетки видны и не прячутся под панелями.
   Запас: клетка и ещё 13% высоты экрана вниз и вверх, где лежат панели */
function clampCam(){
  const ww=vw/cam.z,wh=vh/cam.z,c=Math.abs(Math.cos(cam.a)),s=Math.abs(Math.sin(cam.a)),lo=vh<520,q=lo?0:Math.min(3.5*S,wh*.13),m=lo?.2*S:S,mx=m+q*s,my=m+q*c;
  const ex=G&&G.tur&&G.tur.w>1?3.5*S:0;cam.x=clamp(cam.x+ww/2,-mx-ex,W+mx+ex)-ww/2;cam.y=clamp(cam.y+wh/2,-my-(G&&G.tur&&G.tur.w?5.5*S:0),H+my)-wh/2;
}
function zoomAt(sx,sy,nz){
  camAnim=null;nz=clamp(nz,cam.minZ,cam.maxZ);updateCam();
  const a=rayGround(sx,sy,0),cx=cam.x+vw/2/cam.z,cy=cam.y+vh/2/cam.z;cam.z=nz;cam.x=cx-vw/2/nz;cam.y=cy-vh/2/nz;updateCam();
  const b=rayGround(sx,sy,0);cam.x+=(a[0]-b[0])*S;cam.y+=(a[1]-b[1])*S;clampCam();
}
/* поворот вокруг точки под пальцами: она остаётся на месте */
function rotateAt(sx,sy,da){
  camAnim=null;updateCam();const a=rayGround(sx,sy,0);cam.a=wrapA(cam.a+da);updateCam();
  const b=rayGround(sx,sy,0);cam.x+=(a[0]-b[0])*S;cam.y+=(a[1]-b[1])*S;clampCam();updateCam();
}
/* развернуть карту севером вверх, не сдвигая её центр */
function northView(){camAnim={z:cam.z,x:cam.x,y:cam.y,a:0,t:0};}
function homeZ(){return clamp(Math.min(vw/(9.5*S),vh/(11*S)),.85,1.9);}
/* каменная панель выше прежней ленты: деревню показываем в середине свободной части экрана */
function uiShift(z){return UITH.wc?Math.max(0,$('bar').offsetHeight-60)/2/z/Math.sin(PITCH):0;}
function homeView(){
  const z=homeZ(),hy=BELL.r*S+S/2+uiShift(z)-vh/2/z;
  if(!camReady||!running){cam.a=0;cam.z=z;cam.x=BELL.c*S+S/2-vw/2/z;cam.y=hy;clampCam();return;}
  camAnim={z:z,x:BELL.c*S+S/2-vw/2/z,y:hy,a:0,t:0};
}
function stepCamAnim(dt){
  const a=camAnim;if(!a)return;
  /* двигаем центр, а не угол: при смене масштаба кадр не «уплывает» */
  const k=1-Math.exp(-dt*5),cx=cam.x+vw/2/cam.z,cy=cam.y+vh/2/cam.z,ax=a.x+vw/2/a.z,ay=a.y+vh/2/a.z;
  cam.z+=(a.z-cam.z)*k;const nx=cx+(ax-cx)*k,ny=cy+(ay-cy)*k;cam.x=nx-vw/2/cam.z;cam.y=ny-vh/2/cam.z;
  if(a.a!==undefined)cam.a=wrapA(cam.a+wrapA(a.a-cam.a)*k);
  a.t+=dt;if(a.t>1.8){if(a.a!==undefined)cam.a=a.a;camAnim=null;}
  clampCam();
}
