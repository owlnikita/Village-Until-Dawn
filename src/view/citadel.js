/* ---------- цитадель: растёт этажами, видна поверх тумана ---------- */
const CTN=[0,0,0,0];   /* скверна для шейдера: центр xz, радиус, сила (меньше нуля — светлая) */
function drawCit(){
  const c=G.dark?null:G.cit,on=c&&c.st===1,w=on?(G.demon?-1:1):0;if(c){CTN[0]=c.c+.5;CTN[1]=c.r+.5;}
  if(c&&on){if(CTN[2]<.1||SCENE_FRESH)CTN[2]=SCENE_FRESH?c.R:.2;CTN[2]+=(c.R-CTN[2])*Math.min(1,FDT*.5);CTN[3]=w;}else{CTN[2]=Math.max(0,CTN[2]-FDT*(c?2.2:9));if(CTN[2]<.05)CTN[3]=0;}
  if(!c)return;const x=c.c+.5,z=c.r+.5;if(!onView(x,z,9))return;
  const dm=G.demon,g=Math.max(-.1,heightAt(x,z)),rise=c.lv===1&&c.t<6&&G.day===c.d0?1-Math.pow(1-clamp(c.t/6,0,1),3):1,fall=c.st===2?Math.pow(c.t/CIT_FALL,2):0,H=2.2+c.lv*1.05,y=g-(1-rise)*(H+2)-fall*(H+3),sh=(c.st===2||rise<1?.06:c.fl>0?.04:0)*Math.sin(NOW*70);
  const col=dm?[1.25,1.12,.80]:[1,1,1],T=(m,X,Y,Z,ry,s,o)=>put(MODELS[m],x+X+sh,y+Y,z+Z,ry,s,col,po(Object.assign({sw:-3},o))),na=nightAlpha(G.t)/.6,V=dm?[1,.82,.35]:[.72,.28,1];
  T('citbase',0,-.05,0,.3,1.05);
  const n=2+c.lv;for(let i=0;i<n;i++){const a=.5+i/n*6.283,h=.72+.16*c.lv+.12*(i%3);T('citspire',Math.cos(a)*1.72,.25,Math.sin(a)*1.55,a,.95,{sy:h});}
  let Y=.45,k=1.18;for(let i=0;i<c.lv;i++){T('citkeep',0,Y,0,i*.52,k);Y+=1.05*k;k*=.86;}
  T('citcrown',0,Y,0,.2,k*1.1);const ey=Y+1.05*k,look=Math.atan2(BELL.c+.5-x,BELL.r+.5-z);if(fall<.4)put(MODELS.citeye,x+sh,y+ey+.10*Math.sin(NOW*1.3),z,look,k*(1+.05*Math.sin(NOW*3)),dm?[1.2,1,.5]:[1,1,1],po({sw:-3,gl:1.5}));
  light(x,z,5.5+c.lv*.6,V,.45+.6*na);for(let i=0;i<3;i++)if(Math.random()<FDT*12){const a=Math.random()*6.283,R=rnd(1.2,2.8);part(x+Math.cos(a)*R,y+rnd(.2,H),z+Math.sin(a)*R,-Math.sin(a)*.9,rnd(.3,.9),Math.cos(a)*.9,1.8,rnd(.07,.16),V,.8,-.05,true,.1);}
  /* столб света над оком */
  if(fall<.3){const p=.10+.10*na+.03*Math.sin(NOW*2),y0=y+ey,y1=y0+9;for(const q of [[.30,0],[0,.30]])quad3(TRIA,[x-q[0],y0,z-q[1]],[x+q[0],y0,z+q[1]],[x+q[0]*.2,y1,z+q[1]*.2],[x-q[0]*.2,y1,z-q[1]*.2],V,p);}
  if(c.st===1){bar3(x,y+ey+1.0,z,70,c.hp/c.max,dm?[1,.8,.3]:[.80,.35,1]);if(cam.z>.28)LABELQ.push([x,y+ey+1.5,z,citName()+' · ур. '+c.lv,dm?[1,.90,.55]:[.88,.68,1],17,1]);}
  const s=c.star;if(s){const p=starPos(s),q=clamp(s.t/s.T,0,1);put(MODELS.orb,p[0],p[1],p[2],NOW*4,2.6+.3*Math.sin(NOW*9),V,po({sw:-2,ov:.8,gl:1.8}));part(p[0],p[1],p[2],0,.2,0,.8,.34,V,.8,0,true);light(p[0],p[2],2.6,V,1);ring(s.x*U,s.y*U,1.55,V,.9,.08,TRIA);ring(s.x*U,s.y*U,1.55*(1-q)+.05,[1,.75,1],.9,.06,TRIA);LABELQ.push([p[0],p[1]+.7,p[2],'✕ '+Math.max(1,Math.ceil(s.hp)),[1,.86,1],18,1]);}
}
/* корабль в налёте летит над картой, у цели роняет бомбы */
function drawRaid(a){
  const c=G.cit,d=airDock(),L=c?hyp(c.c+.5-d[0],c.r+.5-d[1])-1.2:14,u=a.st?1-a.t/a.T:a.t/a.T,k=u*u*(3-2*u),x=d[0]+Math.cos(a.a)*L*k,z=d[1]+Math.sin(a.a)*L*k,h=1.15+4.2*Math.min(1,u*3.2),y=heightAt(clamp(x,0,COLS),clamp(z,0,ROWS))*.4+h+.07*Math.sin(NOW*1.4),lv=a.lv||1,q=SHIPV[lv],s=SHIPS[lv].s,ry=Math.atan2(Math.cos(a.a)*(a.st?-1:1),Math.sin(a.a)*(a.st?-1:1)),n=Math.sin(ry),e=Math.cos(ry);if(!onView(x,z,5))return;
  put(MODELS['airship'+(lv===2?'':lv)],x,y,z,ry,s,flagRgb(a.flag.a),po({sw:-3}));q.p.forEach(p=>SPINS.push({m:MODELS.airprop,x:x+(p[0]*e+p[2]*n)*s,y:y+p[1]*s,z:z+(-p[0]*n+p[2]*e)*s,ry:ry,s:s*p[3],t:STEEL,a:NOW*9+p[0],ax:2}));addFlag(x+n*q.f[1]*s,y+q.f[0]*s,z+e*q.f[1]*s,.62*Math.sqrt(s),.44*Math.sqrt(s),a.a*9,a.flag);VISQ.push(x,z,3.4,0,0,0,1);light(x,z,2.6,WARM,.8);
  if(!a.st&&a.T-a.t<2.4&&Math.random()<FDT*9)part(x+rnd(-.4,.4),y-.1,z+rnd(-.4,.4),Math.cos(a.a)*.9,-.4,Math.sin(a.a)*.9,1.3,.22,[.12,.10,.10],1,4.2,false);
}
