/* ---------- воздушные корабли ---------- */
/* винты [x,y,z,размер], флаг [высота, смещение к носу], высота подписи */
const SHIPV=[null,{p:[],f:[.55,-.26],h:2.0},{p:[[0,.30,-.96,1]],f:[.98,-.70],h:2.75},{p:[[-.42,.42,-1.18,1],[.42,.42,-1.18,1]],f:[1.15,-1.05],h:3.2},{p:[[-.70,.55,-1.42,1.25],[.70,.55,-1.42,1.25],[0,.34,-1.62,1.35]],f:[1.45,-1.30],h:3.9}];
function airDock(){const b=G.buildings.find(q=>q.type==='market')||BELLB_();return b?[b.c+bs(b)/2,b.r+bs(b)/2]:[BELL.c+.5,BELL.r+.5];}
/* u: 0 у причала, 1 скрылся в тумане */
function drawShip(o,u,out,name){
  const d=airDock(),e=u*u*(3-2*u),R=27*Math.pow(u,1.7),ca=Math.cos(o.a),sa=Math.sin(o.a),x=d[0]+ca*R,z=d[1]+sa*R;if(!onView(x,z,4))return;
  const y=heightAt(clamp(x,0,COLS),clamp(z,0,ROWS))*(1-e)+1.15+5.2*e+.07*Math.sin(NOW*1.4),ry=Math.atan2(ca*(out?1:-1),sa*(out?1:-1)),t=flagRgb(o.flag.a),lv=clamp(o.lv||2,1,4),s=SHIPS[lv].s,q=SHIPV[lv],c=Math.cos(ry),n=Math.sin(ry);
  put(MODELS['airship'+(lv===2?'':lv)],x,y,z,ry,s,t,po({sw:-2}));q.p.forEach(p=>SPINS.push({m:MODELS.airprop,x:x+(p[0]*c+p[2]*n)*s,y:y+p[1]*s,z:z+(-p[0]*n+p[2]*c)*s,ry:ry,s:s*p[3],t:STEEL,a:NOW*9+p[0],ax:2}));
  addFlag(x+n*q.f[1]*s,y+q.f[0]*s,z+c*q.f[1]*s,.62*Math.sqrt(s),.44*Math.sqrt(s),o.a*9,o.flag);light(x,z,2.6,WARM,.35+.6*nightAlpha(G.t));VISQ.push(x,z,3.6,0,0,0,1);if(cam.z>.45)LABELQ.push([x,y+q.h*s,z,name,[1,.90,.66],14,clamp((1-u)*3,0,1)]);
  if(u<.12&&Math.random()<FDT*14)part(x+rnd(-.5,.5),heightAt(x,z)+.1,z+rnd(-.5,.5),rnd(-.6,.6),.3,rnd(-.6,.6),.9,.16,[.8,.74,.6],.35,-.05,false,.5);
}
const AIRV=10;
function drawAir(){
  const a=G.air;if(a&&a.k==='c')drawRaid(a);else if(a){const u=(a.st?a.T-a.t:a.t)/AIRV;if(u<1)drawShip(a,clamp(u,0,1),!a.st,'«'+a.n+'»');}
  const v=G.visit;if(v){const u=v.t<VIS_IN?1-v.t/VIS_IN:v.t<VIS_IN+VIS_STAY?0:(v.t-VIS_IN-VIS_STAY)/VIS_IN;drawShip(v,clamp(u,0,1),v.t>=VIS_IN+VIS_STAY,'«'+v.n+'»');}
}
