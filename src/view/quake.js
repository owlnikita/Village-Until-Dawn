/* ---------- землетрясение: волну по земле качает шейдер (uQk в gl.js), здесь трещины, пыль и руда ---------- */
const QCALM=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);   /* человек просил меньше движения */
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
  if(grow>0&&old>0)f.cr.forEach((l,q)=>{const N=(l.length-1)*grow;for(let i=0;i<N;i++){const k=Math.min(1,N-i),A=l[i],B=l[i+1],bx=A[0]+(B[0]-A[0])*k,by=A[1]+(B[1]-A[1])*k,m=l.length-1,wd=(.055+.028*(f.m-4))*old,w0=wd*(1-i/m)+.012,w1=wd*(1-(i+k)/m)+.012,dx=bx-A[0],dy=by-A[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,nz=dx/L;
      const x1=A[0]*U,z1=A[1]*U,x2=bx*U,z2=by*U;if(!onView(x1,z1,1)&&!onView(x2,z2,1))continue;const y1=heightAt(x1,z1),y2=heightAt(x2,z2);if(y1<WATER_Y&&y2<WATER_Y)continue;
      const Q=(A_,s0,s1,c,al,h)=>quad3(A_,[x1-nx*s0,y1+h,z1-nz*s0],[x2-nx*s1,y2+h,z2-nz*s1],[x2+nx*s1,y2+h,z2+nz*s1],[x1+nx*s0,y1+h,z1+nz*s0],c,al);
      Q(TRIS,w0*1.9,w1*1.9,[.30,.22,.15],.55*old,.028);Q(TRIS,w0,w1,[.035,.022,.02],.96*old,.036);
      if(hot>0){const b=hot*(.7+.3*Math.sin(NOW*4+i*1.3+q));Q(TRIA,w0*.55,w1*.55,[1,.42,.10],.9*b,.040);if(i%2===0)light(x1,z1,1.5,[1,.42,.12],.5*b);if(Math.random()<FDT*1.6*hot)part(x1+rnd(-.1,.1),y1+.05,z1+rnd(-.1,.1),rnd(-.1,.1),rnd(.5,1.1),0,1.1,.06,[1,.6,.2],.95,-.05,true);}}});
  f.ore.forEach((o,i)=>{const x=o.x*U,z=o.y*U,g=heightAt(x,z),b=.6+.25*Math.sin(NOW*3+i);for(let j=0;j<4;j++){const a_=j*1.7+i;put(MODELS.crystal,x+Math.cos(a_)*.13,g-.02,z+Math.sin(a_)*.12,a_,(.26+.05*o.hp)*(j?.8:1.15),j%2?[1,.80,.34]:[.62,.84,.95],po({ov:.8,gl:1.2+.4*b,sw:-2}));}
    light(x,z,1.6,[1,.78,.36],.8*b);ring(x,z,.36+.04*Math.sin(NOW*4+i),[1,.84,.42],.75,.05,TRIA);if(Math.random()<FDT*4)part(x+rnd(-.2,.2),g+.2,z+rnd(-.2,.2),0,.4,0,1,.05,[1,.9,.55],.9,-.04,true);});
  VISQ.push(x0,z0,2.4+(f.m-3)*.6,0,0,0,1);
}
