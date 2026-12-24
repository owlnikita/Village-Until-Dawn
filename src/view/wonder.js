/* ---------- рисунок чудес: src/sim/wonder.js решает, когда и где, здесь только вид ---------- */
const RAINB=[[1,.30,.28],[1,.58,.20],[1,.86,.25],[.42,.88,.35],[.30,.80,.95],[.36,.48,1],[.76,.40,1]];
function wv(w,i){return w.v[i]||(w.v[i]={clip:null,t:i*.13,bt:0});}
function wIO(w,a,b){return Math.min(clamp(w.t/a,0,1),clamp((w.dur-w.t)/(b||a),0,1));}   /* плавное появление и уход */
const smo=k=>k*k*(3-2*k);
/* отрезок и круг в плоскости экрана: [x,y] относительно опоры */
function scrP(o,x,y){const r=CV.right,u=CV.up;return [o[0]+r[0]*x+u[0]*y,o[1]+r[1]*x+u[1]*y,o[2]+r[2]*x+u[2]*y];}
function scrLine(o,a,b,w,c,al){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l*w,ny=dx/l*w;quad3(TRIA,scrP(o,a[0]-nx,a[1]-ny),scrP(o,b[0]-nx,b[1]-ny),scrP(o,b[0]+nx,b[1]+ny),scrP(o,a[0]+nx,a[1]+ny),c,al);}
function scrDisc(A,o,r0,r1,c,a0,a1,fn){const n=40;for(let i=0;i<n;i++){const p=i/n*6.2832,q=(i+1)/n*6.2832,k=fn?fn(p):1,m=fn?fn(q):1,P=(t,r)=>scrP(o,Math.cos(t)*r,Math.sin(t)*r),a=P(p,r0),b=P(q,r0),d=P(p,r1*k),e=P(q,r1*m);for(const v of [[a,a0],[b,a0],[e,a1],[a,a0],[e,a1],[d,a1]])tri(A,v[0][0],v[0][1],v[0][2],c,v[1]);}}
function eclipseK(){const w=G&&G.wonder;return w&&w.id==='eclipse'?smo(wIO(w,6)):0;}
/* знаки созвездий: точки и связи. Последние четыре пары точек — ноги, они шагают */
const CONST={
  deer:{p:[[-1.1,.5],[-.3,.62],[.6,.6],[1.05,1.15],[1.5,1.05],[1.0,1.6],[.7,2.05],[1.25,2.1],[-1.0,-.1],[-1.15,-.8],[-.65,-.1],[-.55,-.8],[.45,-.1],[.35,-.8],[.75,-.05],[.9,-.8]],l:[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[5,7],[0,8],[8,9],[0,10],[10,11],[2,12],[12,13],[2,14],[14,15]],leg:8},
  bear:{p:[[-1.3,.5],[-.6,.95],[.3,.9],[.9,.75],[1.25,1.0],[1.75,.6],[1.2,.35],[-1.65,.25],[-1.2,-.2],[-1.25,-.85],[-.75,-.15],[-.6,-.85],[.55,-.1],[.45,-.85],[.95,-.1],[1.1,-.85]],l:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,3],[0,7],[0,8],[8,9],[0,10],[10,11],[6,12],[12,13],[6,14],[14,15]],leg:8},
  swan:{p:[[1.7,.35],[1.1,.2],[.4,0],[-.4,-.05],[-1.2,-.1],[.1,.75],[-.35,1.45],[-.9,1.9],[.1,-.75],[-.3,-1.35],[-.85,-1.75]],l:[[0,1],[1,2],[2,3],[3,4],[2,5],[5,6],[6,7],[2,8],[8,9],[9,10],[3,5],[3,8]],wing:1}
};
const WDRAW={
  whale(w){
    const s=w.t/w.dur*2-1,q=wonderAt(w,s),x=q[0]*U,z=q[1]*U,y=3.2+.25*Math.sin(w.t*.7),v=wv(w,0),ry=Math.atan2(Math.cos(w.a),Math.sin(w.a)),k=smo(wIO(w,4));
    po();play(v,'whale.walk',1);PO.sw=-2;PO.gl=1.12;put(MODELS.rig_whale,x,y-1.5,z,ry,3*k,STEEL,PO);w.p=[x,y,z];
    for(let i=0;i<5;i++)VISQ.push(x+Math.sin(ry)*(i-2)*1.3,z+Math.cos(ry)*(i-2)*1.3,3.4,0,0,0,1);
    if(Math.random()<FDT*16)part(x-Math.sin(ry)*rnd(0,4),y+rnd(-.6,.4),z-Math.cos(ry)*rnd(0,4),0,-.25,0,2.2,.07,[.6,.88,1],.9,0,true);
    if(w.jet>0)for(let i=0;i<3;i++)part(x+Math.sin(ry)*1.2,y+1.1,z+Math.cos(ry)*1.2,rnd(-.7,.7),rnd(1.6,2.6),rnd(-.7,.7),1.2,.13,[.75,.92,1],.8,3,false);
  },
  balloon(w){
    const q=wonderAt(w,w.t/w.dur*2-1,0,.5*Math.sin(w.t*.4)),x=q[0]*U,z=q[1]*U,k=smo(wIO(w,3)),y=2.1+.18*Math.sin(w.t*.9);
    put(MODELS.aerostat,x,y,z,w.t*.12,1.25*k,STEEL,po({sw:-2}));w.p=[x,y+1.3,z];VISQ.push(x,z,3.4,0,0,0,1);light(x,z,1.6,WARM,.4);
    if(w.conf>0)for(let i=0;i<3;i++)part(x+rnd(-.3,.3),y+.4,z+rnd(-.3,.3),rnd(-1,1),rnd(.2,1.4),rnd(-1,1),1.6,.09,RAINB[Math.floor(Math.random()*7)],1,2,false);
  },
  slimes(w){
    let px=0,pz=0;for(let i=0;i<7;i++){
      const s=w.t/w.dur*2-1,g=-(i-3)*.62,q=wonderAt(w,s,g+.0,.10*Math.sin(i*2+w.t)),x=q[0]*U,z=q[1]*U,v=wv(w,i),k=(1.35-i*.135)*smo(wIO(w,1.5)),j=w.hop>0?Math.abs(Math.sin(w.t*8+i*.7))*.55:0;
      po();play(v,'slime.walk',1);PO.sw=-2;PO.ov=.78;PO.gl=1.1;put(MODELS.rig_slime,x,Math.max(WATER_Y,heightAt(x,z))+j,z,Math.atan2(Math.cos(w.a),Math.sin(w.a)),k,RAINB[i],PO);
      if(i===3){px=x;pz=z;}if(Math.random()<FDT*2)part(x,heightAt(x,z)+.1,z,0,.3,0,.9,.06,RAINB[i],.8,0,true);
    }
    w.p=[px,heightAt(px,pz)+.3,pz];VISQ.push(px,pz,3.6,0,0,0,1);
  },
  eclipse(w){
    const k=eclipseK(),lo=vh<520?0:1,o=[CV.tx-Math.sin(cam.a)*1.1*lo,2.9+.7*lo,CV.tz-Math.cos(cam.a)*1.1*lo],R=.8/Math.max(.55,cam.z),m=(1-clamp(w.t/6,0,1))*2.4-(1-clamp((w.dur-w.t)/6,0,1))*2.4;
    scrDisc(TRIA,o,R*.9,R*3.4,[1,.72,.42],.32*k,0,p=>1+.10*Math.sin(p*7+w.t*.3)+.07*Math.sin(p*13-w.t*.5));scrDisc(TRIA,o,R*.95,R*1.35,[1,.92,.78],.95*k,0);scrDisc(TRIS,o,0,R,[1,.86,.50],k,k);
    const d=scrP(o,-m*R,m*R*.3);scrDisc(TRIS,d,0,R*.98,[.012,.014,.035],k,k);
    for(let i=0;i<46;i++){const a=i*2.399,r=1.2+(i*37%100)/11;wpart(CV.tx+Math.cos(a)*r,3.4,CV.tz+Math.sin(a)*r*1.4,.05+.035*(i%3),i%4?[.85,.92,1]:[1,.88,.6],k*(.45+.55*Math.sin(w.t*2+i*1.7)),true);}
  },
  fishrain(w){
    w.list.forEach((f,i)=>{const t=w.t-f.at;if(t<0||t>8||f.got)return;const x=f.x*U,z=f.y*U,g=Math.max(WATER_Y,heightAt(x,z));let y=g,sc=1.25*clamp((8-t)*2,0,1),r=f.k*6.28;
      if(t<1.1){y=g+(1.1-t)*6;}else{const u=(t-1.1)*1.7,j=u%1,a=Math.max(0,1-(t-1.1)/9);y=g+Math.sin(j*3.1416)*.42*a;r+=Math.floor(u)*1.9+j*1.2;if(!f.sp){f.sp=1;dust(f.x,f.y,'#8fd0ff',5);sfxAt('bhit',f.x,f.y,.25);}}
      put(MODELS.skyfish,x,y,z,r,sc,i%5?STEEL:[1.4,1,.45],po({sw:-2,gl:1.1}));if(t<1.1)ring(x,z,.18,[.55,.8,1],.6*t,.04);
    });
  },
  stag(w){
    const wk=w.dur-14,s=Math.min(1.05,w.t/wk*2-1),q=wonderAt(w,s),x=q[0]*U,z=q[1]*U,v=wv(w,0),k=smo(Math.min(clamp(w.t/2,0,1),clamp((wk+.5-w.t)/2,0,1))),y=Math.max(WATER_Y,heightAt(x,z));
    w.fl=w.fl||[];if(k>.5&&(!w.lf||w.t-w.lf>.22)){w.lf=w.t;for(let i=0;i<2;i++)w.fl.push([x+rnd(-.35,.35),z+rnd(-.35,.35),w.t,Math.floor(Math.random()*4),rnd(0,6)]);}
    if(w.burst>.9){w.burst=.89;for(let i=0;i<26;i++){const a=i*2.4,r=.25+i*.045;w.fl.push([x+Math.cos(a)*r,z+Math.sin(a)*r,w.t+i*.02,i%4,a]);}}
    w.fl.forEach(f=>{const g=smo(clamp((w.t-f[2])*1.6,0,1))*clamp((w.dur-w.t)/2.5,0,1);if(g>.01&&onView(f[0],f[1],.5)&&heightAt(f[0],f[1])>WATER_Y)put(MODELS[['fl_star','fl_cup','fl_spike','fl_star'][f[3]]],f[0],heightAt(f[0],f[1]),f[1],f[4],1.5*g,[[.75,.92,1],[1,.75,.95],[.85,.75,1],[1,1,.8]][f[3]],po({sw:.03,gl:1.35}));});
    if(k<.02)return;
    po();play(v,'deer.walk',.9);PO.sw=-2;PO.ov=.82;PO.gl=1.45;put(MODELS.rig_deer,x,y,z,Math.atan2(Math.cos(w.a),Math.sin(w.a)),1.75*k,[.62,.92,1],PO);
    w.p=[x,y+.6,z];light(x,z,2.4,[.45,.85,1],1*k);VISQ.push(x,z,3.2,0,0,0,1);if(Math.random()<FDT*22)part(x+rnd(-.35,.35),y+rnd(.1,1),z+rnd(-.35,.35),0,.3,0,1.2,.06,[.75,.95,1],.9,-.05,true);
  },
  giant(w){
    const s=w.t/w.dur*2-1,q=wonderAt(w,s),x=q[0]*U,z=q[1]*U,v=wv(w,0),k=smo(wIO(w,3)),y=Math.max(WATER_Y,heightAt(x,z)),ry=Math.atan2(Math.cos(w.a),Math.sin(w.a));
    po();if(w.wave>0){if(!w.wv){w.wv=1;v.t=0;v.clip=null;}play(v,'golem.attack',.35);}else{w.wv=0;play(v,'golem.walk',.36);}
    PO.sw=-2;PO.ov=.8;put(MODELS.rig_golem,x,y-(1-k)*4.5,z,ry,4.6,[.50,.60,.42],PO);w.p=[x,y+2,z];VISQ.push(x,z,4.2,0,0,0,1);
    for(let i=0;i<4;i++)put(MODELS.fl_star,x+Math.cos(i*1.7)*.35,y+4.1-(1-k)*4.5,z+Math.sin(i*1.7)*.3,i,2,[1,.8,.95],po({sw:.03}));
    const st=Math.floor(w.t/1.35);if(st!==w.st&&k>.7&&FDT>0){w.st=st;const f=st%2?.6:-.6,X=x+Math.cos(ry)*f,Z=z-Math.sin(ry)*f;dust(X*S,Z*S,'#b59a72',12);ring(X,Z,.8,[.8,.7,.5],.5,.1);CV.shake=Math.max(CV.shake,.22);sfxAt('boom',X*S,Z*S,.3);}
  },
  circles(w){
    const x=w.cx*U,z=w.cy*U,k=clamp((w.dur-w.t)/4,0,1),g=clamp(w.t/5,0,1),sd=w.seed,n=3+sd%4,c=[.55,1,.62],b=(.5+.18*Math.sin(w.t*1.6)+(w.hum>0?.5*w.hum:0))*k,at=i=>clamp(g*4-i,0,1);
    if(at(0)>0)ring(x,z,.55*at(0),c,b,.13,TRIA);if(at(1)>0)ring(x,z,1.35*at(1),c,b*.9,.08,TRIA);
    for(let i=0;i<n;i++){const a=i/n*6.283+sd%7+(w.hum>0?w.hum*.4:0),m=at(2);if(m<=0)continue;ring(x+Math.cos(a)*1.35,z+Math.sin(a)*1.35,.34*m,c,b,.08,TRIA);if(sd%2){for(let j=1;j<4;j++)ring(x+Math.cos(a)*(1.35+j*.32),z+Math.sin(a)*(1.35+j*.32),(.15-j*.03)*at(3),c,b,.05,TRIA);}}
    if(sd%3&&at(3)>0)ring(x,z,2.05*at(3),c,b*.7,.06,TRIA);
    light(x,z,3,[.4,1,.5],.6*b);w.p=[x,heightAt(x,z),z];VISQ.push(x,z,3.4,0,0,0,1);if(Math.random()<FDT*8){const a=rnd(0,6.28),r=rnd(.3,2);part(x+Math.cos(a)*r,heightAt(x,z)+.1,z+Math.sin(a)*r,0,.45,0,1.6,.06,[.7,1,.7],.8*k,-.05,true);}
  },
  ufo(w){
    const t=w.t,x=w.cx*U,z=w.cy*U,g=Math.max(WATER_Y,heightAt(x,z)),i=smo(clamp(t/4,0,1)),o=clamp((t-22)/3.5,0,1),f=(1-i)*14-o*o*26,ca=Math.cos(w.a),sa=Math.sin(w.a);
    const X=x-ca*f+Math.sin(t*1.7)*.12,Z=z-sa*f,y=g+3.1+(1-i)*2+o*o*4+.1*Math.sin(t*2.3),bm=smo(Math.min(clamp((t-5)/.8,0,1),clamp((20.5-t)/.8,0,1))),bl=w.blink>0?.5+.5*Math.sin(t*30):0;
    if(t<26)put(MODELS.saucer,X,y,Z,t*2.6,1.7,mix3([.62,.68,.82],[1.2,.6,1.2],bl),po({sw:-2,ov:.45+.2*bl}));light(X,Z,3,mix3([.4,1,.8],[1,.4,.9],bl),.45);w.p=[X,y,Z];VISQ.push(x,z,3.6,0,0,0,1);VISQ.push(X,Z,2.6,0,0,0,1);
    if(bm>.01){const n=24;for(let j=0;j<n;j++){const a=j/n*6.283,b=(j+1)/n*6.283,P=(q,r,h)=>[x+Math.cos(q)*r,h,z+Math.sin(q)*r],A=P(a,.85,g+.03),B=P(b,.85,g+.03),C=P(b,.3,y-.15),D=P(a,.3,y-.15),al=.2*bm;for(const v of [[A,al*.35],[B,al*.35],[C,al],[A,al*.35],[C,al],[D,al]])tri(TRIA,v[0][0],v[0][1],v[0][2],[.45,1,.8],v[1]);}
      ring(x,z,.85,[.5,1,.8],.7*bm,.06,TRIA);light(x,z,1.8,[.4,1,.75],1.2*bm);for(let j=0;j<8;j++){const p=(t*.35+j/8)%1;wpart(x+Math.cos(j*2.4+t)*.5*(1-p),g+p*2.8,z+Math.sin(j*2.4+t)*.5*(1-p),.07,[.7,1,.9],bm,true);}}
    /* олень: стоит, поднимается, висит под тарелкой, возвращается и убегает */
    const up=smo(clamp((t-6)/4,0,1))*smo(clamp((20-t)/4,0,1)),run=Math.max(0,t-21),v=wv(w,0),k=clamp(t/1.2,0,1)*clamp((26.5-t)/1.2,0,1),rx=x-sa*run*1.5,rz=z+ca*run*1.5;
    po();play(v,run>0?'deer.run':up>.02?'deer.run':'deer.eat',up>.02?.5:1);PO.sw=-2;put(MODELS.rig_deer,rx,(run?Math.max(WATER_Y,heightAt(rx,rz)):g)+up*1.45,rz,run?Math.atan2(-sa,ca):w.a+up*t*.9,.95*k,STEEL,PO);
    if(up>.5)LABELQ.push([x,g+up*1.45+.9,z,'?!',[1,1,.7],16,1]);
  },
  ghosts(w){
    const s=w.t/w.dur*2-1,k=smo(wIO(w,3)),ry=Math.atan2(Math.cos(w.a),Math.sin(w.a));
    for(let i=0;i<9;i++){const row=Math.ceil(i/2),q=wonderAt(w,s,1.6-row*.8,i?(i%2?.32:-.32):0),x=q[0]*U,z=q[1]*U,y=Math.max(WATER_Y,heightAt(x,z))+.14+.05*Math.sin(w.t*2+i),v=wv(w,i),m=i===0?'healer':i%4===3?'paladin':i%2?'villA':'villB';
      po();play(v,'hum.walk',.7);PO.sw=-2;PO.ov=.86;PO.gl=1.28;put(MODELS[m],x,y,z,ry,(i===0?.36:CHS*(i>6?.75:1))*k,[.42,.66,.86],PO);
      if(i%2===0){const lx=x+Math.cos(ry)*.2+Math.sin(ry)*.12,lz=z-Math.sin(ry)*.2+Math.cos(ry)*.12;put(MODELS.skylamp,lx,y+.28,lz,0,.42*k,[.6,1,1],po({ov:.7,gl:1.5}));light(lx,lz,1.35,[.4,.85,1],.95*k);}
      if(Math.random()<FDT*3)part(x,y+.2,z,-Math.cos(w.a)*.2,.15,-Math.sin(w.a)*.2,1.6,.13,[.35,.6,.9],.4*k,-.02,true);}
    const q=wonderAt(w,s);w.p=[q[0]*U,heightAt(q[0]*U,q[1]*U)+.4,q[1]*U];VISQ.push(w.p[0],w.p[2],3.6,0,0,0,1);
  },
  lamps(w){
    w.list.forEach((f,i)=>{const t=w.t-f.at;if(t<0||t>21)return;const k=clamp(t/1.2,0,1)*clamp((21-t)/3,0,1)*clamp((w.dur-w.t)/2,0,1),h=.9+t*.24+.05*Math.sin(t*2+i),x=f.x*U+Math.sin(t*.35+f.k*6)*.35+t*.05*Math.cos(w.a),z=f.y*U+Math.cos(t*.3+f.k*6)*.3+t*.05*Math.sin(w.a);
      put(MODELS.skylamp,x,heightAt(f.x*U,f.y*U)+h,z,f.k*6+t*.2,1.15*k,[1,.96-.18*f.k,.9-.35*f.k],po({gl:1.35+.15*Math.sin(NOW*7+i),sw:-2}));light(x,z,1.2,WARM,.55*k);wpart(x,heightAt(f.x*U,f.y*U)+h+.12,z,.34,[1,.55,.2],.28*k,true);});
  },
  sky(w){
    const s=w.t/w.dur*2-1,q=wonderAt(w,s),C=CONST[['deer','bear','swan'][w.seed%3]],o=[q[0]*U,3.7+.2*Math.sin(w.t),q[1]*U],k=smo(wIO(w,3)),fl=w.flare>0?w.flare/1.5:0,r=CV.right,fx=(Math.cos(w.a)*r[0]+Math.sin(w.a)*r[2])>=0?1:-1,z=1.25;
    const P=C.p.map((p,i)=>{let x=p[0],y=p[1];if(C.leg&&i>=C.leg){const n=(i-C.leg)>>1,d=(i-C.leg)&1,a=Math.sin(w.t*4+(n===0||n===3?0:3.14));x+=a*(d?.34:.12);y+=d?Math.max(0,Math.cos(w.t*4+(n===0||n===3?0:3.14)))*.14:0;}else if(C.wing&&i>4)y*=.62+.38*Math.sin(w.t*2.4);else y+=.04*Math.sin(w.t*4+i);return [x*fx*z,y*z];});
    C.l.forEach(l=>{scrLine(o,P[l[0]],P[l[1]],.022,[.62,.80,1],(.55+.45*fl)*k);scrLine(o,P[l[0]],P[l[1]],.09,[.30,.48,1],(.16+.3*fl)*k);});
    P.forEach((p,i)=>{const q=scrP(o,p[0],p[1]),b=.75+.25*Math.sin(w.t*3+i*2);wpart(q[0],q[1],q[2],.13+.1*fl,[1,1,1],k*b,true);wpart(q[0],q[1],q[2],.42+.3*fl,[.4,.62,1],.5*k*b,true);if(Math.random()<FDT*1.4)part(q[0],q[1],q[2],0,-.5,0,1.5,.06,[.8,.9,1],.9*k,.2,true);});
    w.p=[o[0],o[1]+.5,o[2]];light(o[0],o[2],3,[.4,.6,1],.7*k);VISQ.push(o[0],o[2],3.4,0,0,0,1);
  }
};
function drawWonder(){const w=G.wonder;if(w)WDRAW[w.id](w);}
/* ---------- колокол: свет, купол, сияние старших уровней ---------- */
function bellGlow(b,x,z,nk){
  const l=b.lvl,y=b._y;light(x,z+.1,3.4+.5*(l-1),l>=4?[1,.78,.38]:WARM,(1+.08*l)*nk+.02+(l>4?.25:0));
  if(b.rang>0){const k=1-(b.rang%.87)/.87;ring(x,z,.6+k*3.2,[1,.84,.42],(1-k)*.8*Math.min(1,b.rang),.10,TRIA);}
  if(l>4){for(let i=0;i<6;i++){const a=NOW*.9+i*1.047;wpart(x+Math.cos(a)*.55,y+2.55+.12*Math.sin(NOW*2+i*2),z+Math.sin(a)*.55,.07,i%2?[.6,.95,1]:[1,.9,.55],.95,true);}
    const r=CV.right,h=3+4*nk,c=[1,.84,.46],al=.10+.16*nk;for(const s of [-1,1]){const p=[x,y+2.9,z],q=[x,y+2.9+h,z];for(const v of [[p,0,al],[p,.10*s,0],[q,.30*s,0],[p,0,al],[q,.30*s,0],[q,0,0]])tri(TRIA,v[0][0]+r[0]*v[1],v[0][1],v[0][2]+r[2]*v[1],c,v[2]);}}
  if(G.domeT>0){const R=DOME_R*U,k=smo(Math.min(clamp((8-G.domeT)*3,0,1),clamp(G.domeT,0,1))),N=20,M=5,P=(i,j)=>{const a=i/N*6.2832,e=j/M*1.5708;return [x+Math.cos(a)*Math.cos(e)*R,y+Math.sin(e)*R*.62,z+Math.sin(a)*Math.cos(e)*R];};
    for(let j=0;j<M;j++)for(let i=0;i<N;i++)quad3(TRIA,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1),[1,.78,.32],(.10+.07*((i+j)%2)+.03*Math.sin(NOW*5+i))*k);ring(x,z,R,[1,.86,.45],.9*k,.10,TRIA);light(x,z,R,[1,.8,.4],.5*k);}
}
/* ---------- повороты судьбы ---------- */
function drawFate(f){
  if(f.id==='quake'){drawQuake(f);return;}
  if(f.id==='meteor'){
    const x=f.x*U,z=f.y*U,g=Math.max(WATER_Y,heightAt(x,z));VISQ.push(x,z,3,0,0,0,1);
    if(!f.hit){const k=1-Math.min(1,f.t/3),X=x+k*9,Y=g+.3+k*13,Z=z-k*7;put(MODELS.orb,X,Y,Z,NOW*9,7,[1,.62,.25],po({ov:.8,gl:1.8}));light(X,Z,4,[1,.55,.2],1.3);ring(x,z,.4+k*1.4,[1,.4,.2],.7,.07,TRIA);
      for(let i=0;i<4;i++)part(X+rnd(-.15,.15),Y+rnd(-.1,.2),Z+rnd(-.15,.15),.8,1.2,-.6,.8,rnd(.15,.32),i%2?[1,.55,.15]:[1,.85,.4],.9,0,true);return;}
    f.shk=Math.max(0,(f.shk||0)-FDT);const s=.55+.45*f.hp/f.max,w=f.shk>0?Math.sin(NOW*70)*.04:0,b=.6+.25*Math.sin(NOW*3);
    ring(x,z,.75,[.10,.07,.06],.75,.45);put(MODELS.rockA||MODELS.orb,x+w,g-.05,z,1,MODELS.rockA?1.5*s:11*s,[.42,.34,.36],po({ov:.75,sw:-2,gl:1.1}));
    for(let i=0;i<5;i++){const a=i*1.3;put(MODELS.crystal,x+w+Math.cos(a)*.22*s,g+.08,z+Math.sin(a)*.2*s,a,.42*s,[1,.66,.28],po({ov:.8,gl:1.2+b,sw:-2}));}
    light(x,z,2.6,[1,.6,.25],b+.2);ring(x,z,.62+.05*Math.sin(NOW*4),[1,.72,.35],.7,.05,TRIA);if(Math.random()<FDT*9)part(x+rnd(-.25,.25),g+.3,z+rnd(-.25,.25),0,.6,0,1.1,.07,[1,.7,.3],.9,-.05,true);
    bar3(x,g+1.05,z,36,f.hp/f.max,[1,.68,.3]);
  }else if(f.id==='dragon'){
    const bx=BELL.c+.5,bz=BELL.r+.5,q=f.done?clamp((f.t-f.done)/4,0,1):0,a=f.t*1.05+.6,r=4.2-1.6*clamp(f.t/5,0,1)+q*q*16,y=3.4+(1-clamp(f.t/2,0,1))*4+q*5,x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r,v=f._v||(f._v={clip:null,t:0,bt:0});
    po();play(v,'wyv.walk',.55);PO.sw=-2;PO.ov=.28;put(MODELS.rig_wyv,x,y-.6,z,Math.atan2(-Math.sin(a),Math.cos(a)),3.8,[.80,.24,.16],PO);light(x,z,3,[1,.4,.15],.7);VISQ.push(x,z,3,0,0,0,1);
    if(Math.random()<FDT*14)part(x,y,z,rnd(-.3,.3),-.4,rnd(-.3,.3),1.4,.13,[1,.5,.15],.8,0,true);
  }
}
function drawSick(){G.villagers.forEach(v=>{if(v.state==='hide'||v.state==='tower'||Math.random()>FDT*1.6)return;const x=v.x*U,z=v.y*U;if(onView(x,z,.5))part(x+rnd(-.1,.1),heightAt(x,z)+.55,z,rnd(-.1,.1),.35,0,1.3,.09,[.50,.95,.30],.75,-.03,false);});}
