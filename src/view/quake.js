/* ---------- землетрясение: волну по земле качает шейдер (uQk в gl.js), здесь трещины, пыль и руда ---------- */
const QCALM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);   /* человек просил меньше движения */
/* разлом: сплошная лента по сглаженной ломаной. Края рваные, видна дальняя стенка, внизу тлеет жар, по краям вздыблены глыбы */
function riftOf(l,f,q){
  if(l._r&&l._m===f.m)return l._r;const R=mulberry((Math.round(l[0][0])*31+Math.round(l[l.length-1][1])*17+q*7)|0),P=[],n=l.length-1,at=i=>l[clamp(i,0,n)];
  for(let i=0;i<n;i++)for(let k=0;k<4;k++){const t=k/4,a=at(i-1),b=at(i),c=at(i+1),d=at(i+2),h=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);P.push([h(0)*U,h(1)*U]);}
  P.push([at(n)[0]*U,at(n)[1]*U]);const N=P.length,W0=.13+.085*Math.max(0,f.m-4);
  const r=P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(N-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz)||1,u=i/(N-1),w=W0*Math.pow(1-u,.75)*(.55+.45*Math.min(1,u*6))+.012,nx=-dz/L,nz=dx/L,w1=w*(.72+R()*.6),w2=w*(.72+R()*.6);
    return {x:p[0],z:p[1],y:heightAt(p[0],p[1]),nx:nx,nz:nz,w1:w1,w2:w2,r1:w1+.05+w*(.35+R()*.5),r2:w2+.05+w*(.35+R()*.5),s:R(),t:R(),wet:heightAt(p[0],p[1])<WATER_Y};});
  l._m=f.m;l._r=r;return r;
}
function drawRift(l,f,q,grow,hot,old){
  const r=riftOf(l,f,q),N=(r.length-1)*grow,b=biomeAt(Math.floor(r[0].x),Math.floor(r[0].z)),so=b===1?[.62,.46,.28]:b===4?[.17,.14,.14]:b===6?[.46,.44,.60]:b===5?[.26,.24,.28]:[.34,.25,.16],wl=mix3(so,[.10,.07,.05],.45);
  const strip=(A,i,k,a1,a2,b1,b2,c,al,h)=>{const p=r[i],e=r[i+1],ex_=p.x+(e.x-p.x)*k,ez=p.z+(e.z-p.z)*k;quad3(A,[p.x+p.nx*a1*old,p.y+h,p.z+p.nz*a1*old],[ex_+e.nx*b1*old,e.y+h,ez+e.nz*b1*old],[ex_+e.nx*b2*old,e.y+h,ez+e.nz*b2*old],[p.x+p.nx*a2*old,p.y+h,p.z+p.nz*a2*old],c,al);};
  for(let i=0;i<N&&i<r.length-1;i++){
    const p=r[i],e=r[i+1],k=Math.min(1,N-i);if(p.wet||e.wet||(!onView(p.x,p.z,1.5)&&!onView(e.x,e.z,1.5)))continue;
    strip(TRIS,i,k,-p.r1,p.r2,-e.r1,e.r2,so,.80,.026);strip(TRIS,i,k,-p.w1,p.w2,-e.w1,e.w2,[.030,.020,.020],1,.034);
    /* стенка, обращённая к камере: та, что дальше на север */
    const far=p.nz<0?1:-1,W=far>0?[p.w2,e.w2]:[p.w1,e.w1];strip(TRIS,i,k,far*W[0],far*W[0]*.36,far*W[1],far*W[1]*.36,wl,.95,.038);strip(TRIS,i,k,far*W[0],far*W[0]*.80,far*W[1],far*W[1]*.80,mix3(so,[1,.9,.75],.22),.9,.041);
    if(hot>0){const g=hot*(.75+.25*Math.sin(NOW*3+i*.7+q));strip(TRIA,i,k,-far*W[0]*.05,-far*p[far>0?'w1':'w2']*.62,-far*W[1]*.05,-far*e[far>0?'w1':'w2']*.62,[1,.36,.07],.85*g,.044);if(i%4===0)light(p.x,p.z,1.9,[1,.42,.12],.55*g);if(Math.random()<FDT*.9*hot)part(p.x+rnd(-.15,.15),p.y+.05,p.z+rnd(-.1,.1),rnd(-.1,.1),rnd(.5,1.2),0,1.2,.06,[1,.6,.2],.95,-.05,true);}
    /* глыбы вдоль краёв */
    if(i%2===0&&i<r.length-3&&k>=1){const sd=p.s<.5?-1:1,w=(sd<0?p.r1:p.r2)*.92*old,s=(.34+.55*p.t)*Math.min(1.25,.5+(f.m-4)*.32)*old;put(MODELS['rock'+'ABC'[Math.floor(p.s*2.99)]],p.x+p.nx*sd*w,p.y-.05,p.z+p.nz*sd*w,p.t*6.28,s,mix3(so,[1,1,1],.18),po({ov:.75,sw:-2}));}
  }
}
function drawQuake(f){
  const a=quakeAmp(f)*(QCALM?.35:1),D=qkMain(f.m),u=clamp((f.t-QK_PRE)/D,0,1),x0=f.x*U,z0=f.y*U;
  QK[0]=x0;QK[1]=z0;QK[2]=Math.max(0,f.t-(f.t<QK_PRE?0:QK_PRE));QK[3]=a*.30;
  if(a>.01&&FDT>0){CV.shake=Math.max(CV.shake,a*(QCALM?.15:.62));
    /* пыль поднимается вдоль гребня волны и от домов */
    const n=a*FDT*70;for(let i=0;i<n;i++){const X=rnd(CV.x0,CV.x1),Z=rnd(CV.z0,CV.z1);if(X<0||Z<0||X>COLS||Z>ROWS)continue;part(X,heightAt(X,Z)+.05,Z,rnd(-.2,.2)+WIND.w*.3,rnd(.25,.7),0,rnd(.9,1.8),rnd(.16,.34),[.62,.53,.40],.38*Math.min(1,a*2),-.05,false,.3);}
    if(u>0&&u<1){const w=(f.t-QK_PRE)%1.1;for(const k of [0,.55]){const r=(w+k)*6*1.6;ring(x0,z0,r,[.95,.80,.52],.30*a*(1-Math.min(1,r/16)),.35,TRIA,64);}}
    G.buildings.forEach(b=>{if(Math.random()<FDT*a*2.2&&onView(b._x||0,b._z||0,1))part(b._x+rnd(-.4,.4),b._y+rnd(.3,1),b._z+rnd(-.3,.4),rnd(-.4,.4),.1,rnd(-.2,.3),.8,rnd(.05,.09),[.55,.50,.45],1,3.4,false);});
  }
  /* трещины растут от эпицентра, тлеют изнутри и к концу затягиваются */
  const grow=smo(clamp((u-.04)*1.9,0,1)),hot=clamp(1-(f.t-QK_PRE-D)/16,0,1)*(f.m>5?1:.45),old=f.ore.length?1:clamp((QK_PRE+D+60-f.t)/6,0,1);
  if(grow>0&&old>0)f.cr.forEach((l,q)=>drawRift(l,f,q,grow,hot,old));
  f.ore.forEach((o,i)=>{const x=o.x*U,z=o.y*U,g=heightAt(x,z),b=.6+.25*Math.sin(NOW*3+i);for(let j=0;j<4;j++){const a_=j*1.7+i;put(MODELS.crystal,x+Math.cos(a_)*.13,g-.02,z+Math.sin(a_)*.12,a_,(.26+.05*o.hp)*(j?.8:1.15),j%2?[1,.80,.34]:[.62,.84,.95],po({ov:.8,gl:1.2+.4*b,sw:-2}));}
    light(x,z,1.6,[1,.78,.36],.8*b);ring(x,z,.36+.04*Math.sin(NOW*4+i),[1,.84,.42],.75,.05,TRIA);if(Math.random()<FDT*4)part(x+rnd(-.2,.2),g+.2,z+rnd(-.2,.2),0,.4,0,1,.05,[1,.9,.55],.9,-.04,true);});
  VISQ.push(x0,z0,2.4+(f.m-3)*.6,0,0,0,1);
}
