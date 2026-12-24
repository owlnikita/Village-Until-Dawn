/* ---------- червь, его земляной след и провалы ---------- */
function drawWorms(){
  (G.holes||[]).forEach(h=>{const x=h.x*U,z=h.y*U,k=Math.min(1,h.t*3)*clamp((26-h.t)/6,0,1);if(!onView(x,z,2))return;ring(x,z,1.25*k,[.05,.035,.03],.92*k,1.24*k,TRIS,30);ring(x,z,1.42*k,[.34,.24,.16],.8*k,.22,TRIS,30);if(h.t<8&&Math.random()<FDT*8)part(x+rnd(-.8,.8),heightAt(x,z)+.1,z+rnd(-.7,.7),0,rnd(.3,.7),0,1.4,rnd(.15,.3),[.55,.45,.34],.4,-.05,false,.3);});
  (G.worms||[]).forEach(m=>{
    const w=m.w,x=m.x*U,z=m.y*U;if(!w)return;
    if(w.st==='under'){
      const y=heightAt(x,z),tx=w.tx*U,tz=w.ty*U,left=w.T-w.t;put(MODELS.mound,x,y-.03+.05*Math.sin(NOW*14),z,Math.atan2(w.tx-w.x,w.ty-w.y),1.15,STEEL,po({}));if(Math.random()<FDT*26)part(x+rnd(-.3,.3),y+.12,z+rnd(-.3,.3),rnd(-.6,.6),rnd(.7,1.5),rnd(-.4,.4),.7,rnd(.06,.13),[.50,.38,.26],1,4,false);
      if(left<1.6){const k=1-left/1.6;ring(tx,tz,WORM_R*U*(1.25-.25*k),[1,.32,.18],.35+.6*k,.09,TRIA);ring(tx,tz,WORM_R*U*k,[1,.55,.25],.55*k,.06,TRIA);if(FDT>0)CV.shake=Math.max(CV.shake,.10*k);}return;}
    const v=m._wv||(m._wv={clip:null,t:0,bt:0,ry:Math.random()*6.28}),C=CLIPS,set=(n,k)=>{const c=C[n],f=clamp(k,0,.9999)*(c[1]-1),i=Math.floor(f);PO.fa=c[0]+i;PO.fb=c[0]+Math.min(i+1,c[1]-1);PO.k=f-i;v.clip=null;};po();
    if(w.st==='rise')set('worm.rise',w.t/.75);else if(w.st==='up')play(v,'worm.idle',1);else if(w.st==='dive')set('worm.dive',w.t/.8);else set('worm.gulp',w.t/1.9);
    PO.sw=-2;PO.fl=m.flash>0?1:0;if(m.burn>0)PO.gl=1.5;const y=heightAt(x,z);put(MODELS.rig_worm,x,y,z,v.ry+.25*Math.sin(NOW*.9),1.02,m.slow>0?[.6,.85,1.2]:STEEL,PO);
    ring(x,z,.95,[.20,.14,.10],.85,.30,TRIS);light(x,z,2.2,[1,.45,.25],.7);if(cam.z>.5&&w.st!=='gulp')LABELQ.push([x,y+3.35,z,m.nm+' '+w.n+'/3',[1,.62,.42],16,1]);if(m.hp<m.maxHp)bar3(x,y+3.1,z,44,m.hp/m.maxHp,[.92,.32,.27]);
    if(w.st==='gulp'){ring(x,z,WORM_EAT*U,[1,.25,.15],.6+.35*Math.sin(NOW*14),.12,TRIA);if(cam.z>.4)LABELQ.push([x,y+2.7,z,'Сейчас утащит!',[1,.4,.3],18,1]);}
  });
}
